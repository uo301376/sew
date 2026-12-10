"use strict";
class Carrusel{
    busqueda;
    actual;
    maximo;
    fotos;

    constructor(busqueda){
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
        this.fotos = [];
    }

    getFotografias(){
    
        var API = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";
        $.getJSON(API, 
        {
            tags: this.busqueda,
            tagmode: "any",
            format: "json"
        })
        .done(datos => {
            this.procesarJSONFotografias(datos);
            this.mostrarFotografias(datos);
        });
    }

    procesarJSONFotografias(datos){
        this.fotos = [];

        $.each(datos.items, (i, item) => {
            this.fotos.push({
                url: item.media.m.replace("_m.", "_z."),
                titulo: item.title
            });

            if (i === this.maximo) {
                return false;
            }
        });

    }


    mostrarFotografias(){
        const articulo = $("<article>").prependTo("main"); 
        $("<h2>").text("Instantáneas de LaVuelta").appendTo(articulo);

        const foto = this.fotos[this.actual];
        $("<img>").attr("src", foto.url).attr("alt", this.textoAlternativo(foto)).appendTo(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia(){
        this.actual++;
        if (this.actual > this.maximo) {
            this.actual = 0;
        }

        const foto = this.fotos[this.actual];
        $("article h2 + img").attr("src", foto.url).attr("alt", this.textoAlternativo(foto));
    }

    textoAlternativo(foto){
        if (foto.titulo.trim() === "") {
            return "Fotografía de La Vuelta Ciclista a España";
        }
        return foto.titulo;
    }

}

const carrusel = new Carrusel("lavuelta");
carrusel.getFotografias();