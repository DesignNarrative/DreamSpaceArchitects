<?php
/**
 * Dream Space Architects — Direct TLS SMTP Lead Mailer (Zero Dependencies)
 * Sends exact user-submitted form details directly to info@dsarch.in Primary Inbox in ~1-2s.
 */
header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
    exit;
}

$configFile = __DIR__ . '/smtp-config.php';
$config = file_exists($configFile) ? require $configFile : [];

$smtpHost = trim($config['smtp_host'] ?? 'smtp.gmail.com');
$smtpPort = (int)($config['smtp_port'] ?? 465);
$smtpUser = trim($config['smtp_user'] ?? '');
$smtpPass = preg_replace('/\s+/', '', (string)($config['smtp_pass'] ?? ''));
$toEmail  = trim($config['to_email'] ?? 'info@dsarch.in');
$defaultFromName = trim($config['from_name'] ?? 'Dream Space Architects Website');

if ($smtpUser === '' || $smtpPass === '') {
    http_response_code(503);
    echo json_encode([
        'success' => false,
        'code'    => 'SMTP_NOT_CONFIGURED',
        'message' => 'SMTP sender credentials are not set yet. Open smtp-config.php and enter smtp_user and smtp_pass.'
    ]);
    exit;
}

$rawBody = file_get_contents('php://input');
$data = json_decode($rawBody ?: '{}', true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid JSON payload']);
    exit;
}

function cleanHeaderValue(string $val): string {
    return trim(str_replace(["\r", "\n"], ' ', $val));
}

$subject    = cleanHeaderValue((string)($data['subject'] ?? 'Website Enquiry — Dream Space Architects'));
$senderName = cleanHeaderValue((string)($data['senderName'] ?? $defaultFromName));
$replyTo    = cleanHeaderValue((string)($data['replyTo'] ?? ''));
if ($replyTo !== '' && !filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
    $replyTo = '';
}

$fields = isset($data['fields']) && is_array($data['fields']) ? $data['fields'] : [];
$lines = [];
$count = count($fields);
foreach ($fields as $idx => $field) {
    $label = trim((string)($field['label'] ?? 'Field'));
    $value = trim((string)($field['value'] ?? ''));
    if ($value === '') {
        $value = 'Not specified';
    }
    if ($idx === $count - 1 && $count > 4) {
        $lines[] = '';
        $lines[] = $label . ':';
        $lines[] = $value;
    } else {
        $lines[] = $label . ': ' . $value;
    }
}

$bodyText = implode("\r\n", $lines);
// RFC 5321 dot-stuffing
$bodyText = preg_replace('/^\./m', '..', $bodyText);

function smtpRead($fp): string {
    $response = '';
    while (!feof($fp)) {
        $line = fgets($fp, 515);
        if ($line === false) break;
        $response .= $line;
        if (isset($line[3]) && $line[3] === ' ') break;
    }
    return $response;
}

function smtpCmd($fp, string $cmd, array $expectedCodes): string {
    fwrite($fp, $cmd . "\r\n");
    $resp = smtpRead($fp);
    $code = (int)substr($resp, 0, 3);
    if (!in_array($code, $expectedCodes, true)) {
        throw new RuntimeException("SMTP error ($code): " . trim($resp));
    }
    return $resp;
}

try {
    $transport = ($smtpPort === 465) ? "ssl://{$smtpHost}:{$smtpPort}" : "tcp://{$smtpHost}:{$smtpPort}";
    $ctx = stream_context_create([
        'ssl' => [
            'verify_peer'      => true,
            'verify_peer_name' => true,
        ]
    ]);

    $fp = @stream_socket_client($transport, $errno, $errstr, 12, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) {
        throw new RuntimeException("Could not connect to SMTP host: $errstr ($errno)");
    }
    stream_set_timeout($fp, 12);

    $greeting = smtpRead($fp);
    if ((int)substr($greeting, 0, 3) !== 220) {
        throw new RuntimeException('SMTP greeting failed: ' . trim($greeting));
    }

    smtpCmd($fp, 'EHLO dsarch.in', [250]);

    if ($smtpPort === 587) {
        smtpCmd($fp, 'STARTTLS', [220]);
        if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
            throw new RuntimeException('Failed to enable STARTTLS encryption');
        }
        smtpCmd($fp, 'EHLO dsarch.in', [250]);
    }

    smtpCmd($fp, 'AUTH LOGIN', [334]);
    smtpCmd($fp, base64_encode($smtpUser), [334]);
    smtpCmd($fp, base64_encode($smtpPass), [235]);

    smtpCmd($fp, "MAIL FROM:<{$smtpUser}>", [250]);
    smtpCmd($fp, "RCPT TO:<{$toEmail}>", [250, 251]);
    smtpCmd($fp, 'DATA', [354]);

    $encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $encodedFromName = '=?UTF-8?B?' . base64_encode($senderName) . '?=';
    $msgId = '<' . bin2hex(random_bytes(12)) . '@dsarch.in>';
    $dateHeader = date('r');

    $headers = [
        "Date: {$dateHeader}",
        "Message-ID: {$msgId}",
        "From: {$encodedFromName} <{$smtpUser}>",
        "To: <{$toEmail}>",
    ];
    if ($replyTo !== '') {
        $headers[] = "Reply-To: <{$replyTo}>";
    }
    $headers[] = "Subject: {$encodedSubject}";
    $headers[] = 'MIME-Version: 1.0';
    $headers[] = 'Content-Type: text/plain; charset=UTF-8';
    $headers[] = 'Content-Transfer-Encoding: 8bit';

    $rawMessage = implode("\r\n", $headers) . "\r\n\r\n" . $bodyText . "\r\n.";
    smtpCmd($fp, $rawMessage, [250]);
    @fwrite($fp, "QUIT\r\n");
    fclose($fp);

    echo json_encode(['success' => true]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
