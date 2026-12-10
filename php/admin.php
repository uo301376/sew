<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorClasificaciones.php
require_once 'controladorAdmin.php';
//Crear instancia de la clase ControladorClasificaciones
$controlador = new ControladorAdmin();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Clasificaciones
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Pablo Suárez Alcántara">
    <meta name="description" content="Zona privada para la administracion del sitio web LaVuelta2026"> 
    
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <link rel="icon" href="../multimedia/favicon.ico">
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css">
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css">

    <script src="../js/buscador.js" defer></script>
    <script src="../js/menu.js" defer></script>
</head>

<body>

<header>
    <h1><a href="../index.html" title="Página de inicio de LaVuelta2026">LaVuelta2026</a></h1>

    <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>

    <nav>
        <a href="../index.html" title="Página de inicio de LaVuelta2026">Inicio</a>
        <a href="../ciclista.html" title="Información del ciclista">Ciclista</a>
        <a href="../equipo.html" title="Información del equipo del ciclista">Equipo</a>
        <a href="../etapa.html" title="Información de la etapa">Etapa</a>
        <a href="../meteorologia.html" title="Información meteorológica de la etapa">Meteorología</a>
        <a href="../clasificaciones.php" title="Clasificaciones de La Vuelta 2026">Clasificaciones</a>
        <a href="../juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
        <a href="../ayuda.html" title="Ayuda sobre el uso del proyecto">Ayuda</a>
    </nav>
    
</header>

<!--Herramientas-->
<div>
    <search aria-label="Buscador">
        <label for="busqueda"><img src="../multimedia/buscador.png" alt="icono lupa" width="16" height="16" /></label>
        <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
    </search>
    <a href="admin.php" title="Zona de administración de LaVuelta2026" aria-current="page"><img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" /> Admin</a>
</div>

<nav aria-label="migas">
    <ol>
        <li><a href="../index.html" title="Página de inicio de LaVuelta2026">Inicio</a> &gt;&gt;</li>
        <li>Admin</li>
    </ol>
</nav>

<main>
    <!--Muestra el resultado obtenido de la invocación del método obtenerContenidoMain() de la Clase ControladorClasificaciones-->
    <?= $contenidoMain ?>
</main>

<footer>
   <p>Pablo Suárez Alcántara</p>
    <address>
         <a href="mailto:UO301376@uniovi.es" title="Enviar un correo electrónico">UO301376@uniovi.es</a>
    </address>  
</footer>

</body>
</html>
