<?php
session_start();
if (!isset($_SESSION['usuario'])) {
    header('Location: ../../index.php');
    exit;
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../controllers/AdminController.php';

$adminController = new AdminController();
$codigoQR = $_GET['codigo_qr'] ?? '';

// Obtener información del vehículo
$vehiculo = null;
if ($codigoQR) {
    $db = Database::getConnection();
    $stmt = $db->prepare("
        SELECT v.*, tv.nombre as tipo_vehiculo 
        FROM vehiculos v 
        INNER JOIN tipos_vehiculos tv ON v.tipo_id = tv.tipo_id 
        WHERE v.codigo_qr = ? AND v.activo = TRUE
    ");
    $stmt->execute([$codigoQR]);
    $vehiculo = $stmt->fetch();
}

// Verificar si existe la librería QR
$qrLibraryExists = file_exists('../libs/phpqrcode/qrlib.php');
$qrFile = '';

if ($qrLibraryExists && $vehiculo) {
    require_once '../libs/phpqrcode/qrlib.php';
    
    $qrContent = $codigoQR;
    $qrFile = '../temp/qr_' . $codigoQR . '.png';

    // Crear directorio temp si no existe
    if (!file_exists('../temp')) {
        mkdir('../temp', 0777, true);
    }

    // Generar QR
    QRcode::png($qrContent, $qrFile, QR_ECLEVEL_L, 10, 2);
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Comprobante de Registro - Parqueadero</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 20px;
            background: white;
        }
        .comprobante {
            max-width: 400px;
            margin: 0 auto;
            border: 2px solid #333;
            padding: 20px;
            text-align: center;
        }
        .header {
            background: #2c3e50;
            color: white;
            padding: 15px;
            margin: -20px -20px 20px -20px;
        }
        .qr-container {
            margin: 20px 0;
            padding: 15px;
            border: 1px dashed #ccc;
            background: #f9f9f9;
        }
        .qr-image {
            max-width: 200px;
            height: auto;
        }
        .info-item {
            margin: 10px 0;
            text-align: left;
            padding: 5px 0;
            border-bottom: 1px solid #eee;
        }
        .label {
            font-weight: bold;
            color: #2c3e50;
            display: inline-block;
            width: 120px;
        }
        .value {
            color: #333;
        }
        .footer {
            margin-top: 20px;
            font-size: 12px;
            color: #666;
            border-top: 1px solid #ccc;
            padding-top: 10px;
        }
        .no-print {
            text-align: center;
            margin-top: 20px;
        }
        .no-qr-message {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
        }
        @media print {
            body { 
                margin: 0; 
                padding: 0;
            }
            .no-print { 
                display: none !important; 
            }
            .comprobante {
                border: none;
                box-shadow: none;
            }
        }
        .btn-primary, .btn-secondary {
            display: inline-block;
            padding: 10px 20px;
            margin: 5px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            border: none;
            cursor: pointer;
        }
        .btn-primary {
            background: #3498db;
            color: white;
        }
        .btn-primary:hover {
            background: #2980b9;
        }
        .btn-secondary {
            background: #95a5a6;
            color: white;
        }
        .btn-secondary:hover {
            background: #7f8c8d;
        }
    </style>
</head>
<body>
    <?php if ($vehiculo): ?>
        <div class="comprobante">
            <div class="header">
                <h2>GESTIÓN DE PARQUEADERO</h2>
                <h3>COMPROBANTE DE REGISTRO</h3>
            </div>
            
            <div class="qr-container">
                <h4>CÓDIGO QR ASIGNADO</h4>
                <?php if ($qrLibraryExists && file_exists($qrFile)): ?>
                    <img src="<?php echo $qrFile; ?>" alt="Código QR" class="qr-image">
                <?php else: ?>
                    <div class="no-qr-message">
                        <p><strong>Código QR:</strong></p>
                        <p style="font-family: monospace; font-size: 16px; background: #f5f5f5; padding: 10px; margin: 10px 0;">
                            <?php echo htmlspecialchars($vehiculo['codigo_qr']); ?>
                        </p>
                        <p><small>Librería QR no disponible. Use el código de texto para registro.</small></p>
                    </div>
                <?php endif; ?>
                <small>Use este código para ingresar y salir del parqueadero</small>
            </div>
            
            <div class="vehicle-info">
                <div class="info-item">
                    <span class="label">Propietario:</span>
                    <span class="value"><?php echo htmlspecialchars($vehiculo['propietario']); ?></span>
                </div>
                <div class="info-item">
                    <span class="label">Documento:</span>
                    <span class="value"><?php echo htmlspecialchars($vehiculo['documento']); ?></span>
                </div>
                <div class="info-item">
                    <span class="label">Tipo Vehículo:</span>
                    <span class="value"><?php echo htmlspecialchars($vehiculo['tipo_vehiculo']); ?></span>
                </div>
                <div class="info-item">
                    <span class="label">Marca:</span>
                    <span class="value"><?php echo htmlspecialchars($vehiculo['marca']); ?></span>
                </div>
                <div class="info-item">
                    <span class="label">Color:</span>
                    <span class="value"><?php echo htmlspecialchars($vehiculo['color']); ?></span>
                </div>
                <div class="info-item">
                    <span class="label">Placa:</span>
                    <span class="value"><?php echo htmlspecialchars($vehiculo['placa']); ?></span>
                </div>
            </div>
            
            <div class="footer">
                <p>Fecha de registro: <?php echo date('d/m/Y H:i:s'); ?></p>
                <p>Este comprobante identifica su vehículo en el sistema del parqueadero</p>
            </div>
        </div>
        
        <div class="no-print">
            <button onclick="window.print()" class="btn-primary">Imprimir Comprobante</button>
            <a href="admin.php" class="btn-secondary">Volver al Administrador</a>
        </div>
        
        <script>
            // Auto-print al cargar la página
            window.onload = function() {
                setTimeout(function() {
                    window.print();
                }, 500);
            };
        </script>
    <?php else: ?>
        <div style="text-align: center; padding: 50px;">
            <h3 style="color: #e74c3c;">Error: Vehículo no encontrado</h3>
            <p>El código QR proporcionado no corresponde a ningún vehículo activo.</p>
            <a href="admin.php" class="btn-primary">Volver al Administrador</a>
        </div>
    <?php endif; ?>
</body>
</html>