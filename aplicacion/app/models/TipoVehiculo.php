<?php
class TipoVehiculo {
    private $conn;
    private $table_name = "tipos_vehiculos";

    public $tipo_id;
    public $nombre;
    public $cupos_maximos;

    public function __construct($db) {
        $this->conn = $db;
    }

    // Consultar cupos disponibles
    public function getCuposDisponibles() {
        $query = "SELECT * FROM vista_cupos_disponibles";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }
}
?>
