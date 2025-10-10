<?php
session_start();
if (!isset($_SESSION['usuario'])) {
    header('Location: ../../index.php');
    exit;
}

require_once __DIR__ . '/../controllers/AccesoController.php';
$accesoController = new AccesoController();

$filtros = [
    'fecha_ingreso' => $_GET['fecha_ingreso'] ?? '',
    'fecha_salida' => $_GET['fecha_salida'] ?? '',
    'documento' => $_GET['documento'] ?? '',
    'propietario' => $_GET['propietario'] ?? '',
    'tipo_vehiculo' => $_GET['tipo_vehiculo'] ?? '',
    'marca' => $_GET['marca'] ?? '',
    'color' => $_GET['color'] ?? '',
    'placa' => $_GET['placa'] ?? ''
];

$accesos = $accesoController->obtenerAccesos($filtros);
$tiposVehiculos = $accesoController->obtenerTiposVehiculos();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GESTION DE PARQUEADERO - CONSULTA DE ACCESOS</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>GESTION DE PARQUEADERO</h1>
            <h2>CONSULTA DE ACCESOS</h2>
            <div class="user-info">
                <a href="operario.php" class="btn-secondary">Volver a Operador</a>
                <a href="../../index.php?logout=1" class="btn-logout">Cerrar Sesión</a>
            </div>
        </div>
        
        <!-- Formulario de filtros -->
        <div class="filter-section">
            <h3>Filtrar Accesos</h3>
            <form method="GET" class="filter-form">
                <div class="form-row">
                    <div class="form-group">
                        <label for="fecha_ingreso">Fecha de ingreso</label>
                        <input type="date" id="fecha_ingreso" name="fecha_ingreso" 
                               value="<?php echo htmlspecialchars($filtros['fecha_ingreso']); ?>">
                    </div>
                    
                    <div class="form-group">
                        <label for="fecha_salida">Fecha de salida</label>
                        <input type="date" id="fecha_salida" name="fecha_salida"
                               value="<?php echo htmlspecialchars($filtros['fecha_salida']); ?>">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="documento">Documento</label>
                        <input type="text" id="documento" name="documento" placeholder="Buscar por documento"
                               value="<?php echo htmlspecialchars($filtros['documento']); ?>">
                    </div>
                    
                    <div class="form-group">
                        <label for="propietario">Propietario</label>
                        <input type="text" id="propietario" name="propietario" placeholder="Buscar por propietario"
                               value="<?php echo htmlspecialchars($filtros['propietario']); ?>">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="tipo_vehiculo">Tipo vehículo</label>
                        <select id="tipo_vehiculo" name="tipo_vehiculo">
                            <option value="">Todos los tipos</option>
                            <?php foreach ($tiposVehiculos as $tipo): ?>
                                <option value="<?php echo htmlspecialchars($tipo['nombre']); ?>"
                                    <?php if ($filtros['tipo_vehiculo'] == $tipo['nombre']) echo 'selected'; ?>>
                                    <?php echo htmlspecialchars($tipo['nombre']); ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>
                    
                    <div class="form-group">
                        <label for="marca">Marca</label>
                        <input type="text" id="marca" name="marca" placeholder="Buscar por marca"
                               value="<?php echo htmlspecialchars($filtros['marca']); ?>">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="color">Color</label>
                        <input type="text" id="color" name="color" placeholder="Buscar por color"
                               value="<?php echo htmlspecialchars($filtros['color']); ?>">
                    </div>
                    
                    <div class="form-group">
                        <label for="placa">Placa</label>
                        <input type="text" id="placa" name="placa" placeholder="Buscar por placa"
                               value="<?php echo htmlspecialchars($filtros['placa']); ?>">
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn-primary">Buscar</button>
                    <a href="listado.php" class="btn-secondary">Limpiar Filtros</a>
                </div>
            </form>
        </div>

        <!-- Resultados -->
        <div class="results-section">
            <h3>Resultados de la Consulta (<?php echo count($accesos); ?> registros)</h3>
            
            <?php if (empty($accesos)): ?>
                <div class="no-data">No se encontraron registros con los filtros aplicados</div>
            <?php else: ?>
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Fecha Ingreso</th>
                                <th>Fecha Salida</th>
                                <th>Documento</th>
                                <th>Propietario</th>
                                <th>Tipo vehículo</th>
                                <th>Marca</th>
                                <th>Color</th>
                                <th>Placa</th>
                                <th>Estado</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($accesos as $acceso): ?>
                                <tr>
                                    <td><?php echo htmlspecialchars($acceso['fecha_ingreso']); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['fecha_salida'] ?? '--'); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['documento']); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['propietario']); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['tipo_vehiculo']); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['marca']); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['color']); ?></td>
                                    <td><?php echo htmlspecialchars($acceso['placa']); ?></td>
                                    <td>
                                        <span class="estado <?php echo strtolower($acceso['estado']); ?>">
                                            <?php echo htmlspecialchars($acceso['estado']); ?>
                                        </span>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            <?php endif; ?>
        </div>
    </div>
</body>
</html>