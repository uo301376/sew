<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';


mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT); 

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $db = null;
        try {
            $cadenaSQL = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $db = $this->conectarServidor();
            $db->multi_query($cadenaSQL);
            
            do {
                $resultado = $db->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($db->more_results() && $db->next_result());

            return "Base de datos '{$this->database}' creada con éxito.";
        }
        catch (mysqli_sql_exception $e) {
            return "Error MySQL al crear la base de datos: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al crear la base de datos: " . $e->getMessage();
        }
        finally {
            if ($db !== null) {
                $db->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $db = null;

        try {
      
            $cadenaSQL = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $db = $this->conectarServidor();
            $db->query($cadenaSQL);

            return "Base de datos '{$this->database}' borrada con éxito.";
        }
        catch (mysqli_sql_exception $e) {
            return "Error mysql al borrar la base de datos: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al borrar la base de datos: " . $e->getMessage();
        }
        finally {
            if ($db !== null) {
                $db->close();
            }
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el método */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
       $db = null;

        try {

            $cadenaSQL = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $db = $this->conectarServidor();
            $db->multi_query($cadenaSQL);

            do {
                $resultado = $db->store_result();
                if ($resultado instanceof mysqli_result) {
                    $resultado->free();
                }
            } while ($db->more_results() && $db->next_result());

            return "Base de datos '{$this->database}' reinicializada: se han vaciado todas las tablas.";
        }
        catch (mysqli_sql_exception $e) {
            return "Error MySQL al reinicializar la base de datos: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al reinicializar la base de datos: " . $e->getMessage();
        }
        finally {
            if ($db !== null) {
                try {
                    $db->query("SET FOREIGN_KEY_CHECKS = 1");
                }
                catch (Exception $e) {

                }
                $db->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
        $db = null;
        $sentencia = null;
        $archivo = null;

        try {
            $ruta = __DIR__ . "/etapas.csv";

            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo '$ruta'.");
            }

            $db = $this->conectarBaseDatos();
            $sentencia = $db->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            $archivo = fopen($ruta, "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo '$ruta'.");
            }

            fgetcsv($archivo, null, ";", "\"", "\\");

            $insertadas = 0;
            while (($fila = fgetcsv($archivo, null, ";", "\"", "\\")) !== false) {
                if (count($fila) < 5) {
                    continue;
                }

                $etapa = (int) $fila[0];
                $fecha = $fila[1];
                $salida = $fila[2];
                $llegada = $fila[3];
                $kilometros = (float) str_replace(" km", "", $fila[4]);

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas desde etapas.csv.";
        }
        catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1062) {
                return "Las etapas ya estan, ya se cargó el csv. Usa Reinicializar BD para volver a cargarlas.";
            }
            return "Error MySQL al cargar las etapas: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al cargar las etapas: " . $e->getMessage();
        }
        finally {
            if (is_resource($archivo)) {
                fclose($archivo);
            }
            if ($sentencia instanceof mysqli_stmt) {
                $sentencia->close();
            }
            if ($db !== null) {
                $db->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $db = null;
        $consultaEquipo = null;
        $consultaCorredor = null;

        try {
            $ruta = __DIR__ . "/../js/lavuelta.json";
            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo '$ruta'.");
            }

            $texto = file_get_contents($ruta);
            if ($texto === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }
            $texto = preg_replace('/^\xEF\xBB\xBF/', '', $texto); 

            $datos = json_decode($texto, true);
            if (!is_array($datos) || !isset($datos["equipos"])) {
                throw new Exception("El archivo lavuelta.json no tiene el formato esperado.");
            }

            $db = $this->conectarBaseDatos();
            $consultaEquipo = $db->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $consultaCorredor = $db->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $numEquipos = 0;
            $numCorredores = 0;

            foreach ($datos["equipos"] as $indice => $equipo) {
                $idEquipo = $indice + 1;
                $codigoUci = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];

                $consultaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $consultaEquipo->execute();
                $numEquipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"];

                    $consultaCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $consultaCorredor->execute();
                    $numCorredores++;
                }
            }

            return "Se han cargado $numEquipos equipos y $numCorredores corredores desde lavuelta.json.";
        }
        catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1062) {
                return "Los equipos y corredores ya estaban cargados. Usa Reinicializar BD para volver a cargarlos.";
            }
            return "Error MySQL al cargar los equipos y corredores: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al cargar los equipos y corredores: " . $e->getMessage();
        }
        finally {
            if ($consultaEquipo instanceof mysqli_stmt) {
                $consultaEquipo->close();
            }
            if ($consultaCorredor instanceof mysqli_stmt) {
                $consultaCorredor->close();
            }
            if ($db !== null) {
                $db->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $db = null;
        $consulta = null;

        try {
            $ruta = __DIR__ . "/abandonos.xml";

            if (!file_exists($ruta)) {
                throw new Exception("No se encuentra el archivo '$ruta'.");
            }

            $datos = file_get_contents($ruta);

            if ($datos === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }
            $xml = new SimpleXMLElement($datos);

            $db = $this->conectarBaseDatos();
            $consulta = $db->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;

            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa['numero'];

                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono['dorsal'];
                    $motivo = trim((string) $abandono);

                    $consulta->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $consulta->execute();
                    $insertados++;
                }
            }

            return "Se han cargado $insertados abandonos desde abandonos.xml.";
        }
        catch (mysqli_sql_exception $e) {
            if ($e->getCode() === 1062) {
                return "Los abandonos ya estaban cargados. Usa Reinicializar BD para volver a cargarlos.";
            }
            return "Error MySQL al cargar los abandonos: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al cargar los abandonos: " . $e->getMessage();
        }
        finally {
            if ($consulta instanceof mysqli_stmt) {
                $consulta->close();
            }
            if ($db !== null) {
                $db->close();
            }
        }
        
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    public function obtenerClasificacionEtapas(int $etapa): string
    {

        set_time_limit(300);
        
        $db = null;
        $consulta = null;
        try {

            $db = $this->conectarBaseDatos();
            $db->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            $consulta = $db->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertados = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {

                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {

                    if (!is_numeric($corredor->puesto) || !is_numeric($corredor->dorsal) || (int) $corredor->dorsal === 0) {
                        continue;
                    }

                    $posicion = (int) $corredor->puesto;
                    $dorsal = (int) $corredor->dorsal;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    $consulta->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                    $consulta->execute();
                    $insertados++;
                }
            }

            return "Clasificaciones cargadas desde la etapa 1 hasta la etapa $etapa ($insertados resultados de corredores).";
        }
        catch (mysqli_sql_exception $e) {
            return "Error MySQL al obtener las clasificaciones: " . $e->getMessage();
        }
        catch (Exception $e) {
            return "Error general al obtener las clasificaciones: " . $e->getMessage();
        }
        finally {
            if ($consulta instanceof mysqli_stmt) {
                $consulta->close();
            }
            if ($db !== null) {
                $db->close();
            }
        }
    }
    
    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
    {
        $datos = [
            'etapaActual' => 0,
            'infoEtapa'   => '',
            'etapa'       => [],
            'general'     => [],
            'equipos'     => []
        ];

        $db = null;
        try {

            $db = $this->conectarBaseDatos();
            $resultado = $db->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            if ($fila === null || $fila['ultima'] === null) {
                return $datos; 
            }

            $etapa = (int) $fila['ultima'];
            $datos['etapaActual'] = $etapa;
            $datos['infoEtapa'] = $this->obtenerInfoEtapa($db, $etapa);
            $datos['etapa'] = $this->obtenerClasificacionEtapaIndividual($db, $etapa);
            $datos['general'] = $this->obtenerClasificacionGeneral($db, $etapa);
            $datos['equipos'] = $this->obtenerClasificacionEquipos($db, $etapa);

            return $datos;
        }
        catch (mysqli_sql_exception $e) {
            throw new Exception("Error MySQL al consultar las clasificaciones: " . $e->getMessage());
        }
        finally {
            if ($db !== null) {
                $db->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));

        try {

            $consulta->bind_param("i", $etapa);
            $consulta->execute();
            $resultado = $consulta->get_result();
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            if ($fila === null) {
                return ""; 
            }

            $fecha = (new DateTime($fila['fecha']))->format("d/m/Y");
            return $fila['salida']." > ".$fila['llegada']." - ".$fecha;
        }
        finally {
            $consulta->close();
        }
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));

        try {

            $consulta->bind_param("i", $etapa);
            $consulta->execute();
            $resultado = $consulta->get_result();
            $clasificacion = [];

            while ($fila = $resultado->fetch_assoc()) {
                $clasificacion[] = [
                    'posicion'     => $fila['posicion'],
                    'dorsal'       => $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => $fila['tiempo']
                ];
            }

            $resultado->free();
            return $clasificacion;
        }
        finally {
            $consulta->close();
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));

        try {

            $consulta->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $consulta->execute();
            $resultado = $consulta->get_result();
            $clasificacion = [];
            
            $posicion = 0;

            while ($fila = $resultado->fetch_assoc()) {
                $posicion++;
                $clasificacion[] = [
                    'posicion'     => $posicion,
                    'dorsal'       => $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => $fila['tiempo_total']
                ];
            }

            $resultado->free();
            return $clasificacion;
        }
        finally {
            $consulta->close();
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $consulta = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));

        try {

            $consulta->bind_param("i", $hastaEtapa);
            $consulta->execute();
            $resultado = $consulta->get_result();
            $tiemposPorEtapa = [];   
            $equipos = [];         

            while ($fila = $resultado->fetch_assoc()) {

                $idEquipo = $fila['id_equipo'];
                $tiemposPorEtapa[$fila['etapa']][$idEquipo][] = $fila['tiempo_segundos'];

                if (!isset($equipos[$idEquipo])) {
                    $equipos[$idEquipo] = [
                        'codigo_uci' => $fila['codigo_uci'],
                        'equipo'     => $fila['equipo'],
                        'segundos'   => 0
                    ];
                }
            }
            $resultado->free();

            //en cada etapa se suman los 3 mejores tiempos de cada equipo y se acumulan
            foreach ($tiemposPorEtapa as $tiemposEquipos) {
                foreach ($tiemposEquipos as $idEquipo => $tiempos) {
                    $equipos[$idEquipo]['segundos'] += array_sum(array_slice($tiempos, 0, 3));
                }
            }

            usort($equipos, fn($a, $b) => $a['segundos'] <=> $b['segundos']);
            $clasificacion = [];
            $posicion = 0;
            foreach ($equipos as $equipo) {
                $posicion++;
                $clasificacion[] = [
                    'posicion'   => $posicion,
                    'codigo_uci' => $equipo['codigo_uci'],
                    'equipo'     => $equipo['equipo'],
                    'tiempo'     => $this->formatearSegundos($equipo['segundos'])
                ];
            }

            return $clasificacion;
        }
        finally {
            $consulta->close();
        }
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

    //lo contrario a tiempoEnSegundos
    private function formatearSegundos(int $segundos): string
    {
        $horas = intdiv($segundos, 3600);
        $minutos = intdiv($segundos % 3600, 60);
        $resto = $segundos % 60;

        return sprintf("%02d:%02d:%02d", $horas, $minutos, $resto);
    }

} // Fin de la clase GestorBaseDatos
