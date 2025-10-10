<?php
class Usuario {
    private $conn;
    private $table_name = "operarios";

    public $id;
    public $usuario;
    public $password;
    public $rol;

    public function __construct($db) {
        $this->conn = $db;
    }

    public function login($usuario, $password) {
        $query = "SELECT * FROM " . $this->table_name . " 
                  WHERE usuario = :usuario AND activo = 1 LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(":usuario", $usuario);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            if (hash('sha256', $password) === $row['password']) {
                return $row;
            }
        }
        return false;
    }
}
?>
