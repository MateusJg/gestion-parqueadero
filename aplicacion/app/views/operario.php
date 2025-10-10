<?php
session_start();
if (!isset($_SESSION['usuario'])) {
    header('Location: ../../index.php');
    exit;
}

require_once __DIR__ . '/../controllers/OperarioController.php';
$operarioController = new OperarioController();

// Procesar acciones
$resultado = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $codigoQR = $_POST['codigo_qr'] ?? '';
    $accion = $_POST['accion'] ?? '';
    
    if (!empty($codigoQR)) {
        if ($accion == 'ingreso') {
            $resultado = $operarioController->registrarIngreso($codigoQR, $_SESSION['operario_id']);
        } elseif ($accion == 'salida') {
            $resultado = $operarioController->registrarSalida($codigoQR, $_SESSION['operario_id']);
        }
    } else {
        $resultado = ['success' => false, 'message' => 'Debe ingresar un código QR'];
    }
}

$cupos = $operarioController->obtenerCuposDisponibles();
$ultimaSalida = $operarioController->obtenerUltimaSalida();
$ultimoIngreso = $operarioController->obtenerUltimoIngreso();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GESTION DE PARQUEADERO - ROL OPERARIO</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>GESTION DE PARQUEADERO</h1>
            <h2>ROL OPERARIO</h2>
            <div class="user-info">
                Usuario: <?php echo htmlspecialchars($_SESSION['usuario']); ?>
                <a href="../../index.php?logout=1" class="btn-logout">Cerrar Sesión</a>
            </div>
        </div>
        
        <?php if ($resultado): ?>
            <div class="<?php echo $resultado['success'] ? 'success-message' : 'error-message'; ?>">
                <?php echo $resultado['message']; ?>
            </div>
        <?php endif; ?>
        
        <div class="operario-content">
            <div class="qr-section">
                <form method="POST" class="qr-form">
                    <div class="form-group">
                        <label for="codigo_qr">Código QR del Vehículo</label>
                        <input type="text" id="codigo_qr" name="codigo_qr" required 
                               placeholder="Escanea o ingresa el código QR" autofocus>
                    </div>
                    
                    <div class="button-group">
                        <button type="submit" name="accion" value="ingreso" class="btn-success">Registrar Ingreso</button>
                        <button type="submit" name="accion" value="salida" class="btn-warning">Registrar Salida</button>
                    </div>
                </form>
            </div>
            
            <div class="info-section">
                <div class="info-card">
                    <h3>ULTIMO INGRESO</h3>
                    <div class="ingreso-info">
                        <?php if ($ultimoIngreso): ?>
                            <p><strong>Hora ingreso:</strong> <?php echo date('H:i:s', strtotime($ultimoIngreso['fecha_ingreso'])); ?></p>
                            <p><strong>Vehículo:</strong> <?php echo htmlspecialchars($ultimoIngreso['placa']); ?></p>
                            <p><strong>Propietario:</strong> <?php echo htmlspecialchars($ultimoIngreso['propietario']); ?></p>
                        <?php else: ?>
                            <p>No hay registros de ingreso recientes</p>
                        <?php endif; ?>
                    </div>
                </div>

                <div class="info-card">
                    <h3>ULTIMA SALIDA</h3>
                    <div class="salida-info">
                        <?php if ($ultimaSalida): ?>
                            <p><strong>Hora salida:</strong> <?php echo date('H:i:s', strtotime($ultimaSalida['fecha_salida'])); ?></p>
                            <p><strong>Vehículo:</strong> <?php echo htmlspecialchars($ultimaSalida['placa']); ?></p>
                            <p><strong>Propietario:</strong> <?php echo htmlspecialchars($ultimaSalida['propietario']); ?></p>
                        <?php else: ?>
                            <p>No hay registros de salida recientes</p>
                        <?php endif; ?>
                    </div>
                </div>
                
                <div class="info-card">
                    <h3>CUPOS DISPONIBLES</h3>
                    <div class="cupos-info">
                        <?php foreach ($cupos as $cupo): ?>
                            <div class="cupo-item">
                                <span class="tipo-vehiculo"><?php echo htmlspecialchars($cupo['tipo_vehiculo']); ?></span>
                                <span class="cupo-disponible"><?php echo $cupo['cupos_disponibles']; ?> / <?php echo $cupo['cupos_maximos']; ?></span>
                            </div>
                        <?php endforeach; ?>
                    </div>
                </div>
            </div>
        </div>
        
        <?php if ($_SESSION['rol'] == 'admin'): ?>
            <div class="admin-link">
                <a href="admin.php" class="btn-primary">Ir a Administrador</a>
            </div>
        <?php endif; ?>

        <div class="consultar-link">
            <a href="listado.php" class="btn-secondary">Consultar Accesos</a>
        </div>
    </div>
</body>
</html>