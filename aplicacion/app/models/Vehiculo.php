<?php
class Vehiculo {
    private $conn;
    private $table_name = "vehiculos";

    public function __construct($db) {
        $this->conn = $db;
    }

    // Listar vehículos activos
    public function listarVehiculos() {
        $query = "SELECT v.documento, v.propietario, tv.nombre as tipo_vehiculo, 
                         v.marca, v.color, v.placa
                  FROM vehiculos v
                  INNER JOIN tipos_vehiculos tv ON v.tipo_id = tv.tipo_id
                  WHERE v.activo = 1";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt;
    }

    // Registrar un nuevo vehículo
    public function registrarVehiculo($propietario, $documento, $marca, $color, $placa, $tipo_id, $codigo_qr) {
        $query = "INSERT INTO " . $this->table_name . " 
                  (propietario, documento, marca, color, placa, tipo_id, codigo_qr, activo) 
                  VALUES (:propietario, :documento, :marca, :color, :placa, :tipo_id, :codigo_qr, 1)";
        $stmt = $this->conn->prepare($query);

        $stmt->bindParam(":propietario", $propietario);
        $stmt->bindParam(":documento", $documento);
        $stmt->bindParam(":marca", $marca);
        $stmt->bindParam(":color", $color);
        $stmt->bindParam(":placa", $placa);
        $stmt->bindParam(":tipo_id", $tipo_id);
        $stmt->bindParam(":codigo_qr", $codigo_qr);

        if ($stmt->execute()) {
            return true;
        }
        return false;
    }
}
?>
