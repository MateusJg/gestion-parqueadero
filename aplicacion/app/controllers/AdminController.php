<?php
require_once '../config/database.php';

class AdminController {
    private $db;
    
    public function __construct() {
        $this->db = Database::getConnection();
    }
    
    public function obtenerVehiculos($filtro = '') {
        $sql = "
            SELECT v.vehiculo_id, v.documento, v.propietario, tv.nombre as tipo_vehiculo, 
                   v.marca, v.color, v.placa, v.codigo_qr, v.activo
            FROM vehiculos v
            INNER JOIN tipos_vehiculos tv ON v.tipo_id = tv.tipo_id
            WHERE v.activo = TRUE
        ";
        
        if (!empty($filtro)) {
            $sql .= " AND (v.documento LIKE ? OR v.propietario LIKE ? OR v.placa LIKE ?)";
            $param = "%$filtro%";
            $stmt = $this->db->prepare($sql);
            $stmt->execute([$param, $param, $param]);
        } else {
            $stmt = $this->db->query($sql);
        }
        
        return $stmt->fetchAll();
    }
    
    public function agregarVehiculo($datos) {
        try {
            // Generar código QR único
            $codigoQR = 'QR' . uniqid();
            
            $stmt = $this->db->prepare("
                INSERT INTO vehiculos (documento, propietario, tipo_id, marca, color, placa, codigo_qr)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $datos['documento'],
                $datos['propietario'],
                $datos['tipo_id'],
                $datos['marca'],
                $datos['color'],
                $datos['placa'],
                $codigoQR
            ]);
            
            return ['success' => true, 'codigo_qr' => $codigoQR];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
    
    public function actualizarVehiculo($id, $datos) {
        try {
            $stmt = $this->db->prepare("
                UPDATE vehiculos 
                SET documento = ?, propietario = ?, tipo_id = ?, marca = ?, color = ?, placa = ?
                WHERE vehiculo_id = ?
            ");
            
            $stmt->execute([
                $datos['documento'],
                $datos['propietario'],
                $datos['tipo_id'],
                $datos['marca'],
                $datos['color'],
                $datos['placa'],
                $id
            ]);
            
            return ['success' => true];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
    
    public function eliminarVehiculo($id) {
        try {
            $stmt = $this->db->prepare("UPDATE vehiculos SET activo = FALSE WHERE vehiculo_id = ?");
            $stmt->execute([$id]);
            return ['success' => true];
        } catch (PDOException $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }
    
    public function obtenerTiposVehiculos() {
        $stmt = $this->db->query("SELECT tipo_id, nombre FROM tipos_vehiculos");
        return $stmt->fetchAll();
    }
    
    public function obtenerVehiculo($id) {
        $stmt = $this->db->prepare("
            SELECT v.*, tv.nombre as tipo_vehiculo 
            FROM vehiculos v 
            INNER JOIN tipos_vehiculos tv ON v.tipo_id = tv.tipo_id 
            WHERE v.vehiculo_id = ?
        ");
        $stmt->execute([$id]);
        return $stmt->fetch();
    }
}
?>