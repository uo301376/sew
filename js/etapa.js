"use strict";
class CargadorKML{
                                
    #ruta_kml;                                     
    #xml;
    #puntos_kml;
    #salida;

    constructor(ruta_kml){
        this.#ruta_kml = ruta_kml;
        this.#xml = null;
        this.#puntos_kml = [];
        this.#salida = null;
    }

    async leerArchivoKML(){
        try {
            const respuesta = await fetch(this.#ruta_kml);
            if (!respuesta.ok) {
                throw new Error("No se ha podido leer " + this.#ruta_kml + " (código " + respuesta.status + ")");
            }
            const texto = await respuesta.text();
            this.#xml = $.parseXML(texto);

            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            console.error(error);
        }
    }

    procesarArchivoKML(){
        const coordenadas = $("LineString coordinates", this.#xml).text().trim().split(/\s+/);

        this.#puntos_kml = coordenadas.map(punto => 
        {
            const valores = punto.split(",");
            return [Number(valores[1]), Number(valores[0])];
        });

        this.#salida = this.#puntos_kml[0];
    }

    insertarCapaKML(){
        $("<h3>").text("Mapa dinámico").appendTo("main");
        const contenedor = $("<div>").appendTo("main");

        const mapa = L.map(contenedor[0]).setView(this.#salida, 9);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);

        L.marker(this.#salida).addTo(mapa).bindPopup("Salida de la etapa");

        L.polyline(this.#puntos_kml, { color: "red", weight: 4 }).addTo(mapa);
    }
}


class Etapa{

    entrada;
    xml;

    constructor(){
        this.entrada = document.querySelector("#archivoXML");
        this.xml = null;

        this.entrada.addEventListener("change", (evento) => this.cargarArchivo(evento.target.files));
    }

    cargarArchivo(archivos){
        const archivo = archivos[0];
        const tipoXML = /xml/;                                  

        if (archivo.type.match(tipoXML)) {                       
            const lector = new FileReader();
            lector.onload = () => {
                this.xml = $.parseXML(lector.result);
                this.procesarXML();
            };
            lector.readAsText(archivo);
        }
        else {                                                   
            $("<p>").text("Error: Archivo no válido").insertAfter(this.entrada);
        }
    }

    actualizarTitulo(){

        const num_etapa = $("numero", this.xml).text();
        const salida_etapa = $("origen", this.xml).text();
        const meta_etapa = $("destino", this.xml).text();
        const fecha_etapa = new Date($("fecha", this.xml).text()).toLocaleDateString("es-ES", 
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
        });

        $("main > h2").text("Etapa " + num_etapa + ": " + salida_etapa + " a " + meta_etapa + " (" + fecha_etapa + ")");
    }

    procesarXML(){
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        const cargadorKML = new CargadorKML("xml/etapa.kml");
        cargadorKML.leerArchivoKML();
        this.limpiarSelector();
    }

    generarInformacionGeneral(){
        const seccion = $("<section>").appendTo("main");
        $("<h3>").text("Datos").appendTo(seccion);

        const longitud = $("longitud", this.xml);
        const desnivel = $("desnivel", this.xml);
        const tiempoGanador = this.tiempoFormateo($("tiempoGanador", this.xml).text());

        const lista = $("<ul>").appendTo(seccion);
        $("<li>").text("Longitud: " + longitud.text() + " " + longitud.attr("unidades")).appendTo(lista);
        $("<li>").text("Desnivel: " + desnivel.text() + " " + desnivel.attr("unidades")).appendTo(lista);
        $("<li>").text("Tiempo del ganador: " + tiempoGanador).appendTo(lista);
        $("<li>").text("Coordenadas de la salida: " + this.textoCoordenadas("salida")).appendTo(lista);
        $("<li>").text("Coordenadas de la meta: " + this.textoCoordenadas("meta")).appendTo(lista);

        $("<h4>").text("Referencias").appendTo(seccion);
        const listaReferencias = $("<ul>").appendTo(seccion);

        $("referencia", this.xml).each((i, referencia) => {
            const enlace = $(referencia).text();
            const elemento = $("<li>").appendTo(listaReferencias);
            $("<a>").attr("href", enlace).attr("target", "_blank").text(enlace).appendTo(elemento);
        });
    }

    tiempoFormateo(duracion){
        const trozos = duracion.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
        let texto = "";

        if (trozos[1]) { texto += trozos[1] + " h "; }
        if (trozos[2]) { texto += trozos[2] + " min "; }
        if (trozos[3]) { texto += trozos[3] + " s"; }

        return texto.trim();
    }

    textoCoordenadas(punto){
        const longitud = $(punto + " longitudGeo", this.xml);
        const latitud = $(punto + " latitudGeo", this.xml);
        const altitud = $(punto + " altitudGeo", this.xml);

        return "longitud " + longitud.text() + " " + longitud.attr("unidades")
            + ", latitud " + latitud.text() + " " + latitud.attr("unidades")
            + ", altitud " + altitud.text() + " " + altitud.attr("unidades");
    }

    generarClasificaciones(){
        const section = $("<section>").appendTo("main");
        $("<h3>").text("Clasificaciones").appendTo(section);

        this.generarClasificacionLista(section, "Clasificación de la etapa", $("podioEtapa > ciclista", this.xml));
        this.generarClasificacionLista(section, "Clasificación general", $("podioClasificacion > ciclista", this.xml));
        this.generarClasificacionLista(section, "Clasificación general por equipos", $("podioEquipos > equipoClasificado", this.xml));
    }

    generarClasificacionLista(section, titulo, clasificados){
        $("<h4>").text(titulo).appendTo(section);
        const lista = $("<ol>").appendTo(section);

        clasificados.each((i, clasificado) => {
            let nombre;
            if ($("ciclistaNombre", clasificado).length > 0) {
                nombre = $("ciclistaNombre", clasificado).text() + " (" + $("equipo", clasificado).text() + ")";
            }
            else {
                nombre = $("equipoNombre", clasificado).text();
            }

            let texto = nombre + " - " + this.tiempoFormateo($("tiempoTotal", clasificado).text());
            if (i > 0) {
                texto += " (+" + this.tiempoFormateo($("diferenciaTiempo", clasificado).text()) + ")";
            }

            $("<li>").text(texto).appendTo(lista);
        });
    }

    generarMultimedia(){
        const seccion = $("<section>").appendTo("main");
        $("<h3>").text("Multimedia").appendTo(seccion);

        const descripcion = $("origen", this.xml).text() + " a " + $("destino", this.xml).text();

        $("fotografia", this.xml).each((i, fotografia) => {
            $("<img>").attr("src", $(fotografia).text()).attr("alt", "Fotografía " + (i + 1) + " de la etapa " + descripcion).appendTo(seccion);
        });

        $("video", this.xml).each((i, video) => {
            const elementoVideo = $("<video>").attr("controls", "controls").appendTo(seccion);
            $("<source>").attr("src", $(video).text()).attr("type", "video/mp4").appendTo(elementoVideo);
        });
        $("podcast", this.xml).each((i, podcast) => {
            const elementoAudio = $("<audio>").attr("controls", "controls").appendTo(seccion);
            $("<source>").attr("src", $(podcast).text()).attr("type", "audio/mpeg").appendTo(elementoAudio);
        });
    }

    generarAltimetria(){
        const section = $("<section>").appendTo("main");
        $("<h3>").text("Altimetría").appendTo(section);

        $("<img>").attr("src", "xml/altimetria.svg").attr("alt", "Gráfico de altimetría de la etapa " + $("origen", this.xml).text() + " a " + $("destino", this.xml).text())
        .appendTo(section);
    }

    limpiarSelector(){
        $("label[for='archivoXML']").remove();
        $(this.entrada).remove();
    }

}
const etapa = new Etapa();