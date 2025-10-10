<?php
require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../models/Usuario.php";

class AuthController {
    private $db;
    private $usuario;

    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
        $this->usuario = new Usuario($this->db);
    }

    public function login($usuario, $password) {
        $result = $this->usuario->login($usuario, $password);
        if ($result) {
            session_start();
            $_SESSION['usuario'] = $result['usuario'];
            $_SESSION['rol'] = $result['rol'];
            $_SESSION['usuario_id'] = $result['operario_id']; // Guardamos ID real

            if ($result['rol'] == 'admin') {
                header("Location: app/views/admin.php");
            } else {
                header("Location: app/views/operario.php");
            }
        } else {
            header("Location: index.php?error=1");
        }
    }

    public function logout() {
        session_start();
        session_destroy();
        header("Location: index.php");
    }
}
?>
