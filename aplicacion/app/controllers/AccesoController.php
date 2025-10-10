<?php
require_once '../config/database.php';

class AccesoController {
    private $db;
    
    public function __construct() {
        $this->db = Database::getConnection();
    }
    
    public function obtenerAccesos($filtros = []) {
        $sql = "
            SELECT 
                a.acceso_id,
                DATE(a.fecha_ingreso) as fecha_ingreso,
                DATE(a.fecha_salida) as fecha_salida,
                v.documento,
                v.propietario,
                tv.nombre as tipo_vehiculo,
                v.marca,
                v.color,
                v.placa,
                CASE 
                    WHEN a.fecha_salida IS NULL THEN 'DENTRO'
                    ELSE 'SALIÓ'
                END as estado
            FROM accesos a
            INNER JOIN vehiculos v ON a.vehiculo_id = v.vehiculo_id
            INNER JOIN tipos_vehiculos tv ON v.tipo_id = tv.tipo_id
            WHERE 1=1
        ";
        
        $params = [];
        
        // Aplicar filtros
        if (!empty($filtros['fecha_ingreso'])) {
            $sql .= " AND DATE(a.fecha_ingreso) = ?";
            $params[] = $filtros['fecha_ingreso'];
        }
        
        if (!empty($filtros['fecha_salida'])) {
            $sql .= " AND DATE(a.fecha_salida) = ?";
            $params[] = $filtros['fecha_salida'];
        }
        
        if (!empty($filtros['documento'])) {
            $sql .= " AND v.documento LIKE ?";
            $params[] = "%" . $filtros['documento'] . "%";
        }
        
        if (!empty($filtros['propietario'])) {
            $sql .= " AND v.propietario LIKE ?";
            $params[] = "%" . $filtros['propietario'] . "%";
        }
        
        if (!empty($filtros['tipo_vehiculo'])) {
            $sql .= " AND tv.nombre LIKE ?";
            $params[] = "%" . $filtros['tipo_vehiculo'] . "%";
        }
        
        if (!empty($filtros['marca'])) {
            $sql .= " AND v.marca LIKE ?";
            $params[] = "%" . $filtros['marca'] . "%";
        }
        
        if (!empty($filtros['color'])) {
            $sql .= " AND v.color LIKE ?";
            $params[] = "%" . $filtros['color'] . "%";
        }
        
        if (!empty($filtros['placa'])) {
            $sql .= " AND v.placa LIKE ?";
            $params[] = "%" . $filtros['placa'] . "%";
        }
        
        $sql .= " ORDER BY a.fecha_ingreso DESC";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        
        return $stmt->fetchAll();
    }
    
    public function obtenerTiposVehiculos() {
        $stmt = $this->db->query("SELECT DISTINCT nombre FROM tipos_vehiculos");
        return $stmt->fetchAll();
    }
}
?>