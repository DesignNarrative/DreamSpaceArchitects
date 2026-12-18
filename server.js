const http = require('http');
const fs = require('fs');
const path = require('path');
const tls = require('tls');
const net = require('net');
const crypto = require('crypto');

const PORT = 8080;
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

function loadSmtpConfig() {
  const cfgPath = path.join(__dirname, 'smtp-config.php');
  const defaults = {
    smtp_host: 'smtp.gmail.com',
    smtp_port: 465,
    smtp_user: '',
    smtp_pass: '',
    from_name: 'Dream Space Architects Website',
    to_email: 'info@dsarch.in'
  };
  if (!fs.existsSync(cfgPath)) return defaults;

  const src = fs.readFileSync(cfgPath, 'utf8');
  const strKeys = ['smtp_host', 'smtp_user', 'smtp_pass', 'from_name', 'to_email'];
  for (const key of strKeys) {
    const m = src.match(new RegExp(`['"]${key}['"]\\s*=>\\s*['"]([^'"]*)['"]`));
    if (m) defaults[key] = m[1].trim();
  }
  const portMatch = src.match(/['"]smtp_port['"]\s*=>\s*(\d+)/);
  if (portMatch) defaults.smtp_port = parseInt(portMatch[1], 10);
  defaults.smtp_pass = defaults.smtp_pass.replace(/\s+/g, '');
  return defaults;
}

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
        // Wait until we have a complete final response line (code + space)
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

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);

  // Direct TLS SMTP Enquiry Mailer Endpoint (matches live send-enquiry.php)
  if ((urlPath === '/send-enquiry.php' || urlPath === '/send-enquiry') && req.method === 'POST') {
    let rawBody = '';
    req.on('data', (chunk) => {
      rawBody += chunk;
      if (rawBody.length > 256 * 1024) req.destroy();
    });
    req.on('end', async () => {
      res.setHeader('Content-Type', 'application/json; charset=UTF-8');
      const cfg = loadSmtpConfig();
      if (!cfg.smtp_user || !cfg.smtp_pass) {
        res.writeHead(503);
        return res.end(JSON.stringify({
          success: false,
          code: 'SMTP_NOT_CONFIGURED',
          message: 'SMTP sender credentials are not set yet. Open smtp-config.php and enter smtp_user and smtp_pass.'
        }));
      }

      let data;
      try {
        data = JSON.parse(rawBody || '{}');
      } catch (_) {
        res.writeHead(400);
        return res.end(JSON.stringify({ success: false, message: 'Invalid JSON payload' }));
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
        res.writeHead(200);
        res.end(JSON.stringify({ success: true }));
      } catch (err) {
        res.writeHead(500);
        res.end(JSON.stringify({ success: false, message: err.message || 'SMTP send failed' }));
      }
    });
    return;
  }

  let filePath = path.join(__dirname, urlPath === '/' ? 'index.html' : urlPath);
  const ext = path.extname(filePath).toLowerCase();

  // Never serve raw PHP source files over HTTP
  if (ext === '.php') {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    return res.end('403 Forbidden');
  }

  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.stat(filePath, (err, stats) => {
    if (err || stats.isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('404 Not Found');
    }

    if (ext === '.mp4') {
      const range = req.headers.range;
      if (!range) {
        res.writeHead(200, {
          'Content-Length': stats.size,
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes'
        });
        fs.createReadStream(filePath).pipe(res);
      } else {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
        const chunksize = (end - start) + 1;
        const file = fs.createReadStream(filePath, { start, end });
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stats.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize,
          'Content-Type': contentType,
        });
        file.pipe(res);
      }
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`DSA Server running at http://localhost:${PORT}/`);
});
