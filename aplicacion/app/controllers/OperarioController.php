<?php
require_once '../config/database.php';

class OperarioController {
    private $db;
    
    public function __construct() {
        $this->db = Database::getConnection();
    }
    
    public function registrarIngreso($codigoQR, $operarioId) {
        try {
            $stmt = $this->db->prepare("CALL sp_registrar_ingreso(?, ?)");
            $stmt->execute([$codigoQR, $operarioId]);
            return ['success' => true, 'message' => 'Ingreso registrado exitosamente'];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
    
    public function registrarSalida($codigoQR, $operarioId) {
        try {
            $stmt = $this->db->prepare("CALL sp_registrar_salida(?, ?)");
            $stmt->execute([$codigoQR, $operarioId]);
            return ['success' => true, 'message' => 'Salida registrada exitosamente'];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
    
    public function obtenerCuposDisponibles() {
        $stmt = $this->db->query("SELECT * FROM vista_cupos_disponibles");
        return $stmt->fetchAll();
    }
    
    public function obtenerUltimaSalida() {
        $stmt = $this->db->query("
            SELECT a.fecha_salida, v.propietario, v.placa 
            FROM accesos a 
            INNER JOIN vehiculos v ON a.vehiculo_id = v.vehiculo_id 
            WHERE a.fecha_salida IS NOT NULL 
            ORDER BY a.fecha_salida DESC 
            LIMIT 1
        ");
        return $stmt->fetch();
    }
    
    public function obtenerUltimoIngreso() {
        $stmt = $this->db->query("
            SELECT a.fecha_ingreso, v.propietario, v.placa 
            FROM accesos a 
            INNER JOIN vehiculos v ON a.vehiculo_id = v.vehiculo_id 
            ORDER BY a.fecha_ingreso DESC 
            LIMIT 1
        ");
        return $stmt->fetch();
    }
}
?>