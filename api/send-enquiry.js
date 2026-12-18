const tls = require('tls');
const net = require('net');
const crypto = require('crypto');

function cleanHeader(str) {
  return String(str || '').replace(/[\r\n]+/g, ' ').trim();
}

function sendSmtpEmail(cfg, mail) {
  return new Promise((resolve, reject) => {
    const host = cfg.smtp_host;
    const port = cfg.smtp_port || 465;
    let socket = null;
    let buffer = '';
    let waitingResolve = null;
    let waitingReject = null;
    let finished = false;

    const fail = (err) => {
      if (finished) return;
      finished = true;
      if (socket) try { socket.destroy(); } catch (_) {}
      if (waitingReject) {
        const r = waitingReject;
        waitingResolve = null;
        waitingReject = null;
        r(err);
      }
      reject(err);
    };

    const attachSocket = (sock) => {
      socket = sock;
      socket.setEncoding('utf8');
      socket.setTimeout(12000, () => fail(new Error('SMTP connection timed out')));
      socket.on('error', fail);
      socket.on('data', (chunk) => {
        buffer += chunk;
        const lines = buffer.split('\r\n');
        for (let i = 0; i < lines.length - 1; i++) {
          const line = lines[i];
          if (/^\d{3} /.test(line)) {
            const fullResp = lines.slice(0, i + 1).join('\r\n');
            buffer = lines.slice(i + 1).join('\r\n');
            if (waitingResolve) {
              const resFn = waitingResolve;
              waitingResolve = null;
              waitingReject = null;
              resFn({ code: parseInt(line.slice(0, 3), 10), text: fullResp });
            }
            break;
          }
        }
      });
    };

    const waitResponse = (expectedCodes) =>
      new Promise((res, rej) => {
        waitingResolve = (resp) => {
          if (!expectedCodes.includes(resp.code)) {
            rej(new Error(`SMTP error (${resp.code}): ${resp.text}`));
          } else {
            res(resp);
          }
        };
        waitingReject = rej;
      });

    const sendCmd = (cmd, expectedCodes) => {
      const p = waitResponse(expectedCodes);
      socket.write(cmd + '\r\n');
      return p;
    };

    (async () => {
      try {
        if (port === 465) {
          const tlsSock = tls.connect({ host, port, servername: host });
          attachSocket(tlsSock);
          await waitResponse([220]);
          await sendCmd('EHLO dsarch.in', [250]);
        } else {
          const tcpSock = net.connect({ host, port });
          attachSocket(tcpSock);
          await waitResponse([220]);
          await sendCmd('EHLO dsarch.in', [250]);
          await sendCmd('STARTTLS', [220]);
          tcpSock.removeAllListeners('data');
          tcpSock.removeAllListeners('error');
          const tlsSock = tls.connect({ socket: tcpSock, servername: host });
          buffer = '';
          attachSocket(tlsSock);
          await new Promise((r, j) => {
            tlsSock.once('secureConnect', r);
            tlsSock.once('error', j);
          });
          await sendCmd('EHLO dsarch.in', [250]);
        }

        await sendCmd('AUTH LOGIN', [334]);
        await sendCmd(Buffer.from(cfg.smtp_user, 'utf8').toString('base64'), [334]);
        await sendCmd(Buffer.from(cfg.smtp_pass, 'utf8').toString('base64'), [235]);
        await sendCmd(`MAIL FROM:<${cfg.smtp_user}>`, [250]);
        await sendCmd(`RCPT TO:<${cfg.to_email}>`, [250, 251]);
        await sendCmd('DATA', [354]);

        const encSubject = '=?UTF-8?B?' + Buffer.from(mail.subject, 'utf8').toString('base64') + '?=';
        const encFromName = '=?UTF-8?B?' + Buffer.from(mail.senderName, 'utf8').toString('base64') + '?=';
        const msgId = `<${crypto.randomBytes(12).toString('hex')}@dsarch.in>`;

        const headers = [
          `Date: ${new Date().toUTCString()}`,
          `Message-ID: ${msgId}`,
          `From: ${encFromName} <${cfg.smtp_user}>`,
          `To: <${cfg.to_email}>`
        ];
        if (mail.replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.replyTo)) {
          headers.push(`Reply-To: <${mail.replyTo}>`);
        }
        headers.push(
          `Subject: ${encSubject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8',
          'Content-Transfer-Encoding: 8bit'
        );

        const safeBody = mail.body.replace(/^\./gm, '..');
        const rawData = headers.join('\r\n') + '\r\n\r\n' + safeBody + '\r\n.';
        await sendCmd(rawData, [250]);

        finished = true;
        try { socket.end('QUIT\r\n'); } catch (_) {}
        resolve();
      } catch (err) {
        fail(err);
      }
    })();
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=UTF-8');

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  const cfg = {
    smtp_host: (process.env.SMTP_HOST || 'smtp.gmail.com').trim(),
    smtp_port: parseInt(process.env.SMTP_PORT || '465', 10),
    smtp_user: (process.env.SMTP_USER || '').trim(),
    smtp_pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''),
    from_name: (process.env.SMTP_FROM_NAME || 'Dream Space Architects Website').trim(),
    to_email: (process.env.SMTP_TO || 'info@dsarch.in').trim()
  };

  if (!cfg.smtp_user || !cfg.smtp_pass) {
    return res.status(503).json({
      success: false,
      code: 'SMTP_NOT_CONFIGURED',
      message: 'Add SMTP_USER and SMTP_PASS in Vercel Settings -> Environment Variables and redeploy.'
    });
  }

  let data = req.body;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (_) { data = null; }
  }
  if (!data || typeof data !== 'object') {
    return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
  }

  const subject = cleanHeader(data.subject || 'Website Enquiry — Dream Space Architects');
  const senderName = cleanHeader(data.senderName || cfg.from_name);
  const replyTo = cleanHeader(data.replyTo || '');
  const fields = Array.isArray(data.fields) ? data.fields : [];

  const lines = [];
  fields.forEach((f, idx) => {
    const label = String(f.label || 'Field').trim();
    const value = String(f.value || '').trim() || 'Not specified';
    if (idx === fields.length - 1 && fields.length > 4) {
      lines.push('', `${label}:`, value);
    } else {
      lines.push(`${label}: ${value}`);
    }
  });

  try {
    await sendSmtpEmail(cfg, {
      subject,
      senderName,
      replyTo,
      body: lines.join('\r\n')
    });
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message || 'SMTP delivery failed'
    });
  }
};
