<?php
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath($_SERVER['SCRIPT_FILENAME']) === __FILE__) {
    http_response_code(403);
    exit('Forbidden');
}

return [
    'smtp_host' => 'smtp.gmail.com',
    'smtp_port' => 465,
    'smtp_user' => 'your-sender-email@gmail.com',
    'smtp_pass' => 'xxxx xxxx xxxx xxxx',
    'from_name' => 'Dream Space Architects Website',
    'to_email'  => 'info@dsarch.in'
];
