"use strict";
class Ciudad{
    nombre;
    pais;
    gentilicio;
    poblacion;
    longitud;
    altitud;
    latitud;
    claveAPI;

    constructor(nombre, pais, gentilicio){
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
    }

    rellenarAtributos(){
        this.poblacion = 2326;
        this.altitud = 60;
        this.longitud = 0.246426;
        this.latitud = 40.252016;
        this.claveAPI = "549f8bb40da743cfcc36f0db62f799e1";
    }

    getCiudad(){
        return this.nombre;
    }

    getPais(){
        return this.pais;
    }

    getInformacionSecundaria(){
        return "<ul>" + "<li>Gentilicio: " + this.gentilicio + "</li>" + "<li>Población: " + this.poblacion + " habitantes</li>" + "</ul>";
    }

    escribeCoordenadas(){
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas: latitud " + this.latitud +
                              ", longitud " + this.longitud +
                              ", altitud " + this.altitud + " m";
        document.querySelector("main > section").appendChild(parrafo);
    }

    getMeteorologia(){
        $.ajax({
            dataType: "xml",
            url: "https://api.openweathermap.org/data/2.5/weather",
            method: "GET",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                appid: this.claveAPI,
                mode: "xml",
                units: "metric",
                lang: "es"
            },
            success: (datos) => {
                const tiempo = this.procesarXML(datos);
                this.mostrarMeteorologia(tiempo);
            },
            error: () => {
                console.error("No se ha podido obtener la información meteorológica");
            }
        });
    }

    procesarXML(datos){
        return {
            temperatura: $('temperature', datos).attr("value"),
            sensacion: $('feels_like', datos).attr("value"),
            humedad: $('humidity', datos).attr("value"),
            presion: $('pressure', datos).attr("value"),
            velocidadViento: $('speed', datos).attr("value"),
            direccionGrados: $('direction', datos).attr("value"),
            direccionCodigo: $('direction', datos).attr("code"),
            salidaSol: this.horaLocal($('sun', datos).attr("rise")),
            puestaSol: this.horaLocal($('sun', datos).attr("set")),
            icono: $('weather', datos).attr("icon"),
            descripcion: $('weather', datos).attr("value")
        };
    }

    mostrarMeteorologia(tiempo){
        const seccion = $("<section>").appendTo("main");

        const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
        $("<h3>").text("El tiempo meteorológico hoy (" + hoy + ")").appendTo(seccion);

        $("<img>")
            .attr("src", "https://openweathermap.org/img/wn/" + tiempo.icono + "@2x.png")
            .attr("alt", "Icono del tiempo: " + tiempo.descripcion)
            .attr("width", 100)
            .attr("height", 100)
            .appendTo(seccion);

        const lista = $("<ul>").appendTo(seccion);
        $("<li>").text("Temperatura: " + tiempo.temperatura + " °C").appendTo(lista);
        $("<li>").text("Sensación térmica: " + tiempo.sensacion + " °C").appendTo(lista);
        $("<li>").text("Humedad: " + tiempo.humedad + " %").appendTo(lista);
        $("<li>").text("Presión atmosférica: " + tiempo.presion + " hPa").appendTo(lista);
        $("<li>").text("Viento: " + tiempo.velocidadViento + " m/s, dirección " + tiempo.direccionCodigo + " (" + tiempo.direccionGrados + "°)").appendTo(lista);
        $("<li>").text("Salida del sol: " + tiempo.salidaSol).appendTo(lista);
        $("<li>").text("Puesta del sol: " + tiempo.puestaSol).appendTo(lista);
    }

    horaLocal(fechaUTC){
        return new Date(fechaUTC + "Z").toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    }

}

const ciudad = new Ciudad("Alcossebre", "España", "gaspachero");
ciudad.rellenarAtributos();

const section = document.createElement("section");

const encabezado = document.createElement("h3");
encabezado.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
section.appendChild(encabezado);

section.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", section);

ciudad.escribeCoordenadas();
ciudad.getMeteorologia();