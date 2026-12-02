<?php
// Recibe la cotización que el cliente arma en Be Cap Studio 3D: la orden de producción en PDF y los logos que subió.
// Guarda todo como cotización en el panel y regresa los enlaces que van en el mensaje de WhatsApp para Be Cap.
require __DIR__ . '/../inc/app.php';
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function responder(int $code, array $data): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') responder(405, ['ok' => false]);
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
  $oh = parse_url($origin, PHP_URL_HOST) . (parse_url($origin, PHP_URL_PORT) ? ':' . parse_url($origin, PHP_URL_PORT) : '');
  if (strcasecmp($oh, (string)($_SERVER['HTTP_HOST'] ?? '')) !== 0) responder(403, ['ok' => false]);
}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 40 * 1024 * 1024) responder(413, ['ok' => false, 'error' => 'Archivos demasiado grandes']);

db();
if (intentos('studio', 60) >= 12) responder(429, ['ok' => false]);
registrar_intento('studio');

$nombre = txt($_POST['nombre'] ?? '', 120);
if ($nombre === '') responder(422, ['ok' => false]);
$folio_web = preg_match('/^BC-\d{6}-\d{4}$/', (string)($_POST['folio'] ?? '')) ? $_POST['folio'] : '';
$resumen = txt($_POST['resumen'] ?? '', 3000);
$piezas = max(1, min(5000, (int)preg_replace('/\D/', '', (string)($_POST['piezas'] ?? '1'))));
$unit = max(0.0, min(100000.0, num($_POST['unitario'] ?? 0)));
$urgente = ($_POST['entrega'] ?? '') === 'urgente';
$cargo_urg = $urgente ? max(0.0, min(100000.0, num($_POST['urgente'] ?? 0))) : 0.0;

// Revisa cada archivo por su contenido real, no por el nombre que trae
function revisar(array $f, array $permitidos, int $max): ?string {
  if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name']) || $f['size'] <= 0 || $f['size'] > $max) return null;
  $head = (string)file_get_contents($f['tmp_name'], false, null, 0, 16);
  $ext = null;
  if (strncmp($head, '%PDF-', 5) === 0) $ext = 'pdf';
  elseif (strncmp($head, "\x89PNG\r\n\x1a\n", 8) === 0) $ext = 'png';
  elseif (strncmp($head, "\xFF\xD8\xFF", 3) === 0) $ext = 'jpg';
  elseif (strncmp($head, 'GIF8', 4) === 0) $ext = 'gif';
  elseif (strncmp($head, 'RIFF', 4) === 0 && substr($head, 8, 4) === 'WEBP') $ext = 'webp';
  return in_array($ext, $permitidos, true) ? $ext : null;
}

$pdf = isset($_FILES['pdf']) ? $_FILES['pdf'] : null;
$pdf_ext = $pdf ? revisar($pdf, ['pdf'], 12 * 1024 * 1024) : null;
$logos = [];
$ZONAS = ['front' => 'Frente', 'left' => 'Lateral izquierdo', 'right' => 'Lateral derecho', 'back' => 'Atrás'];
foreach ($ZONAS as $z => $zn) {
  if (!isset($_FILES['logo_' . $z])) continue;
  $ext = revisar($_FILES['logo_' . $z], ['png', 'jpg', 'gif', 'webp'], 12 * 1024 * 1024);
  if ($ext) $logos[] = [$z, $zn, $_FILES['logo_' . $z], $ext];
}

$cli = cliente_buscar_o_crear($nombre, null, 'web');
$notas = 'Diseño enviado desde Be Cap Studio 3D' . ($folio_web ? " (folio $folio_web)" : '') . ".\n" . $resumen;
q("INSERT INTO cotizaciones (cliente_id, fecha, vigencia, estado, notas, creado, actualizado) VALUES (?,?,?,'borrador',?,?,?)",
  [$cli, date('Y-m-d'), date('Y-m-d', strtotime('+15 days')), mb_substr($notas, 0, 2000), ahora(), ahora()]);
$id = (int)db()->lastInsertId();
$desc = txt('Gorra personalizada Be Cap Studio 3D' . ($folio_web ? " · $folio_web" : ''), 200);
$partidas = [['producto_web_id' => null, 'inventario_id' => null, 'descripcion' => $desc, 'cantidad' => $piezas, 'precio' => $unit, 'importe' => round($piezas * $unit, 2)]];
$dig = json_decode((string)($_POST['digitalizado'] ?? '[]'), true);
foreach (array_slice(is_array($dig) ? $dig : [], 0, 4) as $dg) {
  $pd = max(0.0, min(100000.0, num($dg['p'] ?? 0)));
  $dd = txt($dg['d'] ?? 'Digitalizado', 200) ?: 'Digitalizado';
  if ($pd > 0) $partidas[] = ['producto_web_id' => null, 'inventario_id' => null, 'descripcion' => $dd, 'cantidad' => 1, 'precio' => $pd, 'importe' => $pd];
}
if ($urgente) $partidas[] = ['producto_web_id' => null, 'inventario_id' => null, 'descripcion' => 'Entrega urgente', 'cantidad' => 1, 'precio' => $cargo_urg, 'importe' => $cargo_urg];
$sub = guardar_partidas('cotizacion', $id, $partidas);
q('UPDATE cotizaciones SET subtotal=?, total=? WHERE id=?', [$sub, $sub, $id]);

$dir = dir_cotizaciones();
$out = ['ok' => true, 'folio' => folio('COT', $id), 'pdf' => null, 'logos' => []];
$guardar = function (array $f, string $ext, string $tipo, ?string $zona, string $nombre_final) use ($dir, $id): ?string {
  $archivo = $id . '-' . bin2hex(random_bytes(16)) . '.' . $ext;
  if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $archivo)) return null;
  @chmod($dir . '/' . $archivo, 0644);
  q('INSERT INTO cotizacion_archivos (cotizacion_id, tipo, zona, nombre, archivo, creado) VALUES (?,?,?,?,?,?)', [$id, $tipo, $zona, mb_substr($nombre_final, 0, 190), $archivo, ahora()]);
  return url_archivo($archivo);
};
if ($pdf_ext) $out['pdf'] = $guardar($pdf, 'pdf', 'pdf', null, 'orden-' . ($folio_web ?: folio('COT', $id)) . '.pdf');
foreach ($logos as [$z, $zn, $f, $ext]) {
  $base = pathinfo((string)($f['name'] ?? 'logo'), PATHINFO_FILENAME) ?: 'logo';
  $u = $guardar($f, $ext, 'logo', $zn, 'logo-' . $z . '-' . mb_substr($base, 0, 60) . '.' . $ext);
  if ($u) $out['logos'][] = ['zona' => $zn, 'url' => $u];
}
responder(200, $out);
