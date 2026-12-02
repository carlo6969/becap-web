<?php
// Entrega los archivos que el cliente mandó desde Be Cap Studio 3D: la orden de producción (PDF) y su logo original.
// El nombre lleva una clave aleatoria de 32 caracteres: solo quien recibe el enlace por WhatsApp puede abrirlo.
require __DIR__ . '/../inc/app.php';
$f = (string)($_GET['f'] ?? '');
if (!preg_match('/^\d+-[a-f0-9]{32}\.(pdf|png|jpg|webp|gif)$/', $f, $m)) { http_response_code(404); exit; }
$ruta = dir_cotizaciones() . '/' . $f;
if (!is_file($ruta)) { http_response_code(404); exit; }
$tipos = ['pdf' => 'application/pdf', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'webp' => 'image/webp', 'gif' => 'image/gif'];
$nombre = qv('SELECT nombre FROM cotizacion_archivos WHERE archivo=?', [$f]) ?: $f;
$nombre = preg_replace('/[^\w.\- ()]/u', '_', (string)$nombre);
header('Content-Type: ' . $tipos[$m[1]]);
header('Content-Length: ' . filesize($ruta));
header('Content-Disposition: inline; filename="' . $nombre . '"');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
header('X-Robots-Tag: noindex');
header('Cache-Control: private, max-age=86400');
readfile($ruta);
