"use strict";
class Noticias{
    busqueda;
    url;
    api;

    constructor(busqueda){
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.api = "6CUb8NNf86kXFKcfk7NQMBXy1sFPyOFs0Y0ekYi3";
    }


    async buscar(){
        const url = `${this.url}?api_token=${this.api}&search=${encodeURIComponent(this.busqueda)}&language=es,en&limit=3`;

        const respuesta = await fetch(url);
        if (!respuesta.ok) {
            throw new Error("La api ha respondido con el codigo " + respuesta.status);
        }
        const datos = await respuesta.json();
        return datos;
    }

    procesarInformacion(datos){
        const listaNoticias = [];

        for (let i = 0; i < datos.data.length; i++) {
            listaNoticias.push({
                titular: datos.data[i].title,
                entradilla: datos.data[i].description,
                enlace: datos.data[i].url,
                fuente: datos.data[i].source
            });
        }

        return listaNoticias;
    }

    mostrarNoticias(noticias){
        const seccion = $("<section>").appendTo("main");
        $("<h2>").text("Noticias").appendTo(seccion);

        if (noticias.length === 0) {
            $("<p>").text("No se han encontrado noticias sobre La Vuelta.").appendTo(seccion);
            return;
        }

        $.each(noticias, (i, noticia) => {
            $("<h3>").text(noticia.titular).appendTo(seccion);                  
            $("<p>").text(noticia.entradilla).appendTo(seccion);             

            const parrafoEnlace = $("<p>").appendTo(seccion); 
            $("<a>").attr("href", noticia.enlace).text("Leer la noticia completa en " + noticia.fuente).appendTo(parrafoEnlace);
        });
    }

    async cargarNoticias(){
        try {
            const datos = await this.buscar();
            const listaNoticias = this.procesarInformacion(datos);
            this.mostrarNoticias(listaNoticias);
        } catch (error) {
            console.error(error);
        }
    }

}

const noticias = new Noticias('"La Vuelta" | "Vuelta a España" | "Picnic PostNL"');
noticias.cargarNoticias();
