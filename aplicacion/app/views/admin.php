<?php
session_start();
if (!isset($_SESSION['usuario']) || $_SESSION['rol'] != 'admin') {
    header('Location: ../../index.php');
    exit;
}

require_once __DIR__ . '/../controllers/AdminController.php';
if (!class_exists('AdminController')) {
    die('Error: AdminController class not found. Check if the file path is correct.');
}
$adminController = new AdminController();

// Obtener datos iniciales
$vehiculos = $adminController->obtenerVehiculos();
$tiposVehiculos = $adminController->obtenerTiposVehiculos();
$vehiculoEditar = null;
$error = '';
$resultado = null;

// Procesar búsqueda
if (isset($_GET['buscar']) && !empty($_GET['buscar'])) {
    $vehiculos = $adminController->obtenerVehiculos($_GET['buscar']);
}

// Procesar formularios
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $action = $_POST['action'] ?? '';
    
    if ($action === 'agregar') {
        $resultado = $adminController->agregarVehiculo($_POST);
    } elseif ($action === 'editar' && isset($_POST['vehiculo_id'])) {
        $resultado = $adminController->actualizarVehiculo($_POST['vehiculo_id'], $_POST);
    } elseif ($action === 'eliminar' && isset($_POST['vehiculo_id'])) {
        $resultado = $adminController->eliminarVehiculo($_POST['vehiculo_id']);
    }
    
    // Redirigir después de procesar
    if ($resultado && $resultado['success']) {
        header('Location: admin.php?success=1');
        exit;
    } elseif ($resultado && !$resultado['success']) {
        $error = $resultado['message'];
    }
}

// Obtener vehículo para editar
if (isset($_GET['editar'])) {
    $vehiculoEditar = $adminController->obtenerVehiculo($_GET['editar']);
    if (!$vehiculoEditar) {
        $error = "Vehículo no encontrado";
    }
}

// Mensajes de éxito
$successMessage = '';
if (isset($_GET['success'])) {
    $successMessage = 'Operación realizada exitosamente';
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GESTION DE PARQUEADERO - ROL ADMINISTRADOR</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>GESTION DE PARQUEADERO</h1>
            <h2>ROL ADMINISTRADOR</h2>
            <div class="user-info">
                Usuario: <?php echo htmlspecialchars($_SESSION['usuario']); ?>
                <a href="operario.php" class="btn-secondary">Volver a Operador</a>
                <a href="../../index.php?logout=1" class="btn-logout">Cerrar Sesión</a>
            </div>
        </div>

        <!-- Mensajes -->
        <?php if ($successMessage): ?>
            <div class="success-message"><?php echo $successMessage; ?></div>
        <?php endif; ?>
        
        <?php if (!empty($error)): ?>
            <div class="error-message"><?php echo $error; ?></div>
        <?php endif; ?>

        <div class="admin-content">
            <!-- Búsqueda -->
            <div class="search-section">
                <form method="GET" class="search-form">
                    <input type="text" name="buscar" 
                           placeholder="Buscar por documento, propietario o placa" 
                           value="<?php echo htmlspecialchars($_GET['buscar'] ?? ''); ?>">
                    <button type="submit" class="btn-primary">Buscar</button>
                    <?php if (isset($_GET['buscar'])): ?>
                        <a href="admin.php" class="btn-secondary">Limpiar</a>
                    <?php endif; ?>
                </form>
            </div>

            <!-- Formulario de vehículo -->
            <div class="form-section">
                <h3><?php echo $vehiculoEditar ? 'Editor' : 'Agregar'; ?></h3>
                <form method="POST" class="vehicle-form">
                    <?php if ($vehiculoEditar): ?>
                        <input type="hidden" name="vehiculo_id" value="<?php echo $vehiculoEditar['vehiculo_id']; ?>">
                        <input type="hidden" name="action" value="editar">
                    <?php else: ?>
                        <input type="hidden" name="action" value="agregar">
                    <?php endif; ?>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="documento">Documento</label>
                            <input type="text" id="documento" name="documento" required
                                   value="<?php echo htmlspecialchars($vehiculoEditar['documento'] ?? ''); ?>">
                        </div>
                        
                        <div class="form-group">
                            <label for="propietario">Propietario</label>
                            <input type="text" id="propietario" name="propietario" required
                                   value="<?php echo htmlspecialchars($vehiculoEditar['propietario'] ?? ''); ?>">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="tipo_id">Tipo vehículo</label>
                            <select id="tipo_id" name="tipo_id" required>
                                <option value="">Seleccionar</option>
                                <?php foreach ($tiposVehiculos as $tipo): ?>
                                    <option value="<?php echo $tipo['tipo_id']; ?>"
                                        <?php if (isset($vehiculoEditar) && $vehiculoEditar['tipo_id'] == $tipo['tipo_id']) echo 'selected'; ?>>
                                        <?php echo htmlspecialchars($tipo['nombre']); ?>
                                    </option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label for="marca">Marca</label>
                            <input type="text" id="marca" name="marca"
                                   value="<?php echo htmlspecialchars($vehiculoEditar['marca'] ?? ''); ?>">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label for="color">Color</label>
                            <input type="text" id="color" name="color"
                                   value="<?php echo htmlspecialchars($vehiculoEditar['color'] ?? ''); ?>">
                        </div>
                        
                        <div class="form-group">
                            <label for="placa">Placa</label>
                            <input type="text" id="placa" name="placa" required
                                   value="<?php echo htmlspecialchars($vehiculoEditar['placa'] ?? ''); ?>">
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="submit" class="btn-success">
                            <?php echo $vehiculoEditar ? 'Actualizar' : 'Guardar'; ?>
                        </button>
                        <?php if ($vehiculoEditar): ?>
                            <a href="admin.php" class="btn-secondary">Cancelar</a>
                        <?php endif; ?>
                    </div>
                </form>
            </div>

            <!-- Lista de vehículos -->
            <div class="list-section">
                <h3>Vehículos Registrados (<?php echo count($vehiculos); ?>)</h3>
                
                <?php if (empty($vehiculos)): ?>
                    <div class="no-data">No se encontraron vehículos</div>
                <?php else: ?>
                    <div class="table-container">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Documento</th>
                                    <th>Propietario</th>
                                    <th>Tipo vehículo</th>
                                    <th>Marca</th>
                                    <th>Color</th>
                                    <th>Placa</th>
                                    <th>Código QR</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                <?php foreach ($vehiculos as $vehiculo): ?>
                                    <tr>
                                        <td><?php echo htmlspecialchars($vehiculo['documento']); ?></td>
                                        <td><?php echo htmlspecialchars($vehiculo['propietario']); ?></td>
                                        <td><?php echo htmlspecialchars($vehiculo['tipo_vehiculo']); ?></td>
                                        <td><?php echo htmlspecialchars($vehiculo['marca']); ?></td>
                                        <td><?php echo htmlspecialchars($vehiculo['color']); ?></td>
                                        <td><?php echo htmlspecialchars($vehiculo['placa']); ?></td>
                                        <td>
                                            <span class="qr-code"><?php echo htmlspecialchars($vehiculo['codigo_qr']); ?></span>
                                        </td>
                                        <td class="actions">
                                            <a href="admin.php?editar=<?php echo $vehiculo['vehiculo_id']; ?>" 
                                               class="btn-edit">Editor</a>
                                            <form method="POST" class="inline-form">
                                                <input type="hidden" name="vehiculo_id" value="<?php echo $vehiculo['vehiculo_id']; ?>">
                                                <input type="hidden" name="action" value="eliminar">
                                                <button type="submit" class="btn-delete" 
                                                        onclick="return confirm('¿Está seguro de eliminar este vehículo?')">
                                                    Borrar
                                                </button>
                                            </form>
                                            <a href="imprimir_qr.php?codigo_qr=<?php echo urlencode($vehiculo['codigo_qr']); ?>" 
                                               class="btn-print" target="_blank">Imprimir CR</a>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            </tbody>
                        </table>
                    </div>
                <?php endif; ?>
            </div>
        </div>
    </div>

    <script>
        // Auto-focus en el campo de búsqueda
        document.addEventListener('DOMContentLoaded', function() {
            const searchInput = document.querySelector('input[name="buscar"]');
            if (searchInput) {
                searchInput.focus();
            }
        });

        // Confirmación para eliminar
        document.addEventListener('submit', function(e) {
            if (e.target.classList.contains('inline-form')) {
                const action = e.target.querySelector('input[name="action"]').value;
                if (action === 'eliminar') {
                    if (!confirm('¿Está seguro de que desea eliminar este vehículo?')) {
                        e.preventDefault();
                    }
                }
            }
        });
    </script>
</body>
</html>