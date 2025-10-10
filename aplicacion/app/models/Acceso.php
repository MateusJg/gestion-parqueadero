<?php
class Acceso {
    private $conn;

    public function __construct($db) {
        $this->conn = $db;
    }

    // Ejecutar procedimiento almacenado para registrar ingreso
    public function registrarIngreso($codigo_qr, $operario_id) {
        try {
            $stmt = $this->conn->prepare("CALL sp_registrar_ingreso(:codigo_qr, :operario_id)");
            $stmt->bindParam(":codigo_qr", $codigo_qr);
            $stmt->bindParam(":operario_id", $operario_id);
            $stmt->execute();
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return $row['mensaje'] ?? "Ingreso registrado";
        } catch (PDOException $e) {
            return "⚠️ Error: " . $e->getMessage();
        }
    }

    // Ejecutar procedimiento almacenado para registrar salida
    public function registrarSalida($codigo_qr, $operario_id) {
        try {
            $stmt = $this->conn->prepare("CALL sp_registrar_salida(:codigo_qr, :operario_id)");
            $stmt->bindParam(":codigo_qr", $codigo_qr);
            $stmt->bindParam(":operario_id", $operario_id);
            $stmt->execute();
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            return $row['mensaje'] ?? "Salida registrada";
        } catch (PDOException $e) {
            return "⚠️ Error: " . $e->getMessage();
        }
    }
}
?>
