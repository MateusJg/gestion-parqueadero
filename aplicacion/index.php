<?php
session_start();

// Procesar logout
if (isset($_GET['logout'])) {
    session_destroy();
    header('Location: index.php');
    exit;
}

// Redirigir si ya está autenticado
if (isset($_SESSION['usuario'])) {
    if ($_SESSION['rol'] == 'admin') {
        header('Location: app/views/admin.php');
    } else {
        header('Location: app/views/operario.php');
    }
    exit;
}

// Procesar login
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $usuario = $_POST['usuario'] ?? '';
    $password = $_POST['password'] ?? '';
    $tipo_acceso = $_POST['tipo_acceso'] ?? 'admin';
    
    try {
        require_once 'app/config/database.php';
        $db = Database::getConnection();
        
        // Verificar credenciales
        $stmt = $db->prepare("SELECT operario_id, usuario, password, rol FROM operarios WHERE usuario = ? AND activo = 1");
        $stmt->execute([$usuario]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user && hash('sha256', $password) === $user['password']) {
            // Verificar que el tipo de acceso coincida con el rol
            if ($tipo_acceso !== $user['rol']) {
                $error = "El tipo de acceso seleccionado no coincide con las credenciales";
            } else {
                $_SESSION['usuario'] = $user['usuario'];
                $_SESSION['rol'] = $user['rol'];
                $_SESSION['operario_id'] = $user['operario_id'];
                
                // Redirigir según el rol
                if ($user['rol'] == 'admin') {
                    header('Location: app/views/admin.php');
                } else {
                    header('Location: app/views/operario.php');
                }
                exit;
            }
        } else {
            $error = "Credenciales incorrectas";
        }
    } catch (Exception $e) {
        $error = "Error en el sistema: " . $e->getMessage();
    }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GESTION DE PARQUEADERO - ACCESO</title>
    <link rel="stylesheet" href="app/views/styles.css">
</head>
<body>
    <div class="login-container">
        <div class="login-header">
            <h1>GESTION DE PARQUEADERO</h1>
            <h2>ACCESO</h2>
        </div>
        
        <?php if (!empty($error)): ?>
            <div class="error-message"><?php echo $error; ?></div>
        <?php endif; ?>
        
        <form method="POST" class="login-form">
            <!-- Selector de tipo de acceso -->
            <div class="form-group">
                <label for="tipo_acceso">Tipo de Acceso</label>
                <div class="radio-group">
                    <label class="radio-option">
                        <input type="radio" name="tipo_acceso" value="admin" 
                               <?php echo ($_POST['tipo_acceso'] ?? 'admin') === 'admin' ? 'checked' : ''; ?>>
                        <span class="radio-label">Administrador</span>
                    </label>
                    <label class="radio-option">
                        <input type="radio" name="tipo_acceso" value="operario"
                               <?php echo ($_POST['tipo_acceso'] ?? '') === 'operario' ? 'checked' : ''; ?>>
                        <span class="radio-label">Operario</span>
                    </label>
                </div>
            </div>

            <div class="form-group">
                <label for="usuario">NOMBRE</label>
                <input type="text" id="usuario" name="usuario" required 
                       value="<?php echo htmlspecialchars($_POST['usuario'] ?? ''); ?>">
            </div>
            
            <div class="form-group">
                <label for="password">CONTRASEÑA</label>
                <input type="password" id="password" name="password" required>
            </div>
            
            <button type="submit" class="btn-primary">Ingresar</button>
        </form>
    </div>
</body>
</html>