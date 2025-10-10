<?php
session_start();
if (!isset($_SESSION['usuario'])) {
    header('Location: ../../index.php');
    exit;
}

require_once __DIR__ . '/../controllers/AdminController.php';
$adminController = new AdminController();

$vehiculo = null;
$error = '';
$success = '';

// Obtener vehículo si se está editando
if (isset($_GET['editar'])) {
    $vehiculo = $adminController->obtenerVehiculo($_GET['editar']);
    if (!$vehiculo) {
        $error = "Vehículo no encontrado";
    }
}

// Obtener tipos de vehículos
$tiposVehiculos = $adminController->obtenerTiposVehiculos();

// Procesar formulario
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    
    if ($action === 'agregar') {
        $resultado = $adminController->agregarVehiculo($_POST);
    } elseif ($action === 'editar' && isset($_POST['vehiculo_id'])) {
        $resultado = $adminController->actualizarVehiculo($_POST['vehiculo_id'], $_POST);
    }
    
    if (isset($resultado)) {
        if ($resultado['success']) {
            if ($action === 'agregar') {
                $success = "Vehículo agregado exitosamente. Código QR: " . $resultado['codigo_qr'];
            } else {
                $success = "Vehículo actualizado exitosamente";
            }
            // Limpiar formulario después de agregar
            if ($action === 'agregar') {
                $_POST = [];
            }
        } else {
            $error = $resultado['message'];
        }
    }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GESTION DE PARQUEADERO - FORMULARIO VEHÍCULO</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>GESTION DE PARQUEADERO</h1>
            <h2>FORMULARIO VEHÍCULO</h2>
            <div class="user-info">
                Usuario: <?php echo htmlspecialchars($_SESSION['usuario']); ?>
                <a href="admin.php" class="btn-secondary">Volver a Administrador</a>
                <a href="operario.php" class="btn-secondary">Ir a Operario</a>
                <a href="../../index.php?logout=1" class="btn-logout">Cerrar Sesión</a>
            </div>
        </div>

        <!-- Mensajes -->
        <?php if ($success): ?>
            <div class="success-message"><?php echo $success; ?></div>
        <?php endif; ?>
        
        <?php if ($error): ?>
            <div class="error-message"><?php echo $error; ?></div>
        <?php endif; ?>

        <div class="form-content">
            <div class="form-section">
                <h3><?php echo $vehiculo ? 'EDITAR VEHÍCULO' : 'AGREGAR VEHÍCULO'; ?></h3>
                
                <form method="POST" class="vehicle-form">
                    <?php if ($vehiculo): ?>
                        <input type="hidden" name="vehiculo_id" value="<?php echo $vehiculo['vehiculo_id']; ?>">
                        <input type="hidden" name="action" value="editar">
                    <?php else: ?>
                        <input type="hidden" name="action" value="agregar">
                    <?php endif; ?>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="documento">Documento *</label>
                            <input type="text" id="documento" name="documento" required
                                   value="<?php echo htmlspecialchars($vehiculo['documento'] ?? ($_POST['documento'] ?? '')); ?>">
                        </div>
                        
                        <div class="form-group">
                            <label for="propietario">Propietario *</label>
                            <input type="text" id="propietario" name="propietario" required
                                   value="<?php echo htmlspecialchars($vehiculo['propietario'] ?? ($_POST['propietario'] ?? '')); ?>">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="tipo_id">Tipo vehículo *</label>
                            <select id="tipo_id" name="tipo_id" required>
                                <option value="">Seleccionar tipo</option>
                                <?php foreach ($tiposVehiculos as $tipo): ?>
                                    <option value="<?php echo $tipo['tipo_id']; ?>"
                                        <?php 
                                        $selectedValue = $vehiculo['tipo_id'] ?? ($_POST['tipo_id'] ?? '');
                                        if ($selectedValue == $tipo['tipo_id']) echo 'selected'; 
                                        ?>>
                                        <?php echo htmlspecialchars($tipo['nombre']); ?>
                                    </option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="marca">Marca</label>
                            <input type="text" id="marca" name="marca"
                                   value="<?php echo htmlspecialchars($vehiculo['marca'] ?? ($_POST['marca'] ?? '')); ?>">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="color">Color</label>
                            <input type="text" id="color" name="color"
                                   value="<?php echo htmlspecialchars($vehiculo['color'] ?? ($_POST['color'] ?? '')); ?>">
                        </div>
                        
                        <div class="form-group">
                            <label for="placa">Placa *</label>
                            <input type="text" id="placa" name="placa" required
                                   value="<?php echo htmlspecialchars($vehiculo['placa'] ?? ($_POST['placa'] ?? '')); ?>">
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn-success">
                            <?php echo $vehiculo ? 'ACTUALIZAR' : 'GUARDAR'; ?>
                        </button>
                        <button type="reset" class="btn-secondary">LIMPIAR</button>
                        <a href="admin.php" class="btn-secondary">CANCELAR</a>
                    </div>
                </form>
            </div>

            <!-- Información del vehículo si está editando -->
            <?php if ($vehiculo): ?>
            <div class="info-section">
                <h3>INFORMACIÓN ACTUAL</h3>
                <div class="info-card">
                    <p><strong>Código QR:</strong> <?php echo htmlspecialchars($vehiculo['codigo_qr']); ?></p>
                    <p><strong>Fecha de registro:</strong> <?php echo date('d/m/Y H:i', strtotime($vehiculo['fecha_registro'])); ?></p>
                    <p><strong>Estado:</strong> <?php echo $vehiculo['activo'] ? 'ACTIVO' : 'INACTIVO'; ?></p>
                    
                    <div class="action-links">
                        <a href="imprimir_qr.php?codigo_qr=<?php echo urlencode($vehiculo['codigo_qr']); ?>" 
                           class="btn-print" target="_blank">IMPRIMIR CÓDIGO QR</a>
                        <?php if ($vehiculo['activo']): ?>
                            <form method="POST" action="admin.php" class="inline-form">
                                <input type="hidden" name="vehiculo_id" value="<?php echo $vehiculo['vehiculo_id']; ?>">
                                <input type="hidden" name="action" value="eliminar">
                                <button type="submit" class="btn-delete" 
                                        onclick="return confirm('¿Está seguro de eliminar este vehículo?')">
                                    ELIMINAR VEHÍCULO
                                </button>
                            </form>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
            <?php endif; ?>
        </div>
    </div>

    <script>
        // Auto-focus en el primer campo
        document.addEventListener('DOMContentLoaded', function() {
            const firstInput = document.querySelector('input[type="text"]');
            if (firstInput) {
                firstInput.focus();
            }
        });

        // Confirmación antes de enviar el formulario
        document.querySelector('form').addEventListener('submit', function(e) {
            const requiredFields = this.querySelectorAll('[required]');
            let valid = true;
            
            requiredFields.forEach(field => {
                if (!field.value.trim()) {
                    valid = false;
                    field.style.borderColor = '#e74c3c';
                } else {
                    field.style.borderColor = '';
                }
            });
            
            if (!valid) {
                e.preventDefault();
                alert('Por favor complete todos los campos obligatorios (*)');
            }
        });
    </script>
</body>
</html>