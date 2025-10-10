<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>Gestión de Parqueadero - Acceso</title>
    <link rel="stylesheet" href="app/views/styles.css">
</head>
<body>
    <h2>GESTION DE PARQUEADERO<br>ACCESO</h2>
    <form method="POST" action="index.php">
        <label><input type="radio" name="rol" value="admin"> Administrador</label>
        <label><input type="radio" name="rol" value="operario" checked> Operario</label>
        <br><br>
        <label>NOMBRE</label>
        <input type="text" name="usuario" required>
        <br><br>
        <label>CONTRASEÑA</label>
        <input type="password" name="password" required>
        <br><br>
        <button type="submit" name="login">Login</button>
    </form>
    <?php if (isset($_GET['error'])) echo "<p style='color:red;'>Usuario o contraseña incorrectos</p>"; ?>
</body>
</html>
