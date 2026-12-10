"use strict";
class Ciclista{
    dorsal;
    nacionalidad;
    nacionalidad_codigo;
    nombre;
    apellidos;
    fecha_nacimiento;

    constructor(dorsal, nacionalidad, nacionalidad_codigo, nombre, apellidos, fecha_nacimiento){
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidad_codigo = nacionalidad_codigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fecha_nacimiento = fecha_nacimiento;
    }

    getNombreCompleto(){
        return this.nombre + " - " + this.apellidos;
    }

    getDorsal(){
        return this.dorsal;
    }

    getInformacionAdicional(){
        return this.fecha_nacimiento + ", " + this.nacionalidad;
    }

}

class Equipo{

    nombreEquipo;
    codigoUCI;
    pais;
    director;
    categoria;
    paginaWeb;
    alineacion;

    constructor(nombreEquipo, codigoUCI, pais){
        this.nombreEquipo = nombreEquipo;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.alineacion = [];
    }

    rellenarAtributos(){
        this.director = "Phil West";
        this.categoria = "UCI WorldTeam";
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/TPP/team-picnic-postnl";
    }

    datosBasicos(){
        return this.nombreEquipo + " (" + this.codigoUCI + ")";
    }


    getPais(){
        return this.pais;
    }

    getInformacionSecundaria(){
        return "<ul>" + "<li>Director: " + this.director + "</li>" + "<li>Categoría: " + this.categoria + "</li>" + "</ul>";
    }

    getPaginaWeb(){
        const parrafo = document.createElement("p");
        parrafo.textContent = "Ficha del equipo en la web oficial de La Vuelta: ";

        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = this.paginaWeb;

        parrafo.appendChild(enlace);
        document.querySelector("main > section").appendChild(parrafo);
    }

    async leerEquipo(){
        const respuesta = await fetch("js/lavuelta.json");
        const datos = await respuesta.json();

        const equipoLeido = datos.equipos.find(equipo => equipo.codigo_uci === this.codigoUCI );
        
        this.alinearCiclistas(equipoLeido.corredores);
    }

    alinearCiclistas(corredores){

        corredores.forEach(corredor => { const ciclista = new Ciclista(corredor.dorsal, corredor.nacionalidad, corredor.nacionalidad_codigo,
                                          corredor.nombre, corredor.apellidos, corredor.fecha_nacimiento);
                                        this.alineacion.push(ciclista);
            
        });   
    }

    mostrarAlineacion(){
        const seccion = document.querySelector("main > section:last-of-type");

        const ordenados = this.alineacion.toSorted((a, b) => a.getDorsal() - b.getDorsal());

        ordenados.forEach(ciclista =>{
            const articulo = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();

            const icono = document.createElement("img");
            icono.src = "multimedia/icono-ciclista.png";
            icono.alt = "Icono de un ciclista";
            icono.width = 128;
            icono.height = 128;

            const dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal: " + ciclista.getDorsal();

            const informacion  = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();

            articulo.appendChild(nombre);
            articulo.appendChild(icono);
            articulo.appendChild(dorsal);
            articulo.appendChild(informacion);

            seccion.appendChild(articulo);
        });
    }
}

const equipo = new Equipo("Team Picnic-PostNL", "TPP", "Países Bajos");
equipo.rellenarAtributos();

const seccion = document.createElement("section");

const encabezado = document.createElement("h3");
encabezado.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccion.appendChild(encabezado);

seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

document.querySelector("main > h2").insertAdjacentElement("afterend", seccion);

equipo.getPaginaWeb();

equipo.leerEquipo().then(() => equipo.mostrarAlineacion());