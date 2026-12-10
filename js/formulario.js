"use strict";
class Formulario{
    puntuacion;
    usuario;
    descripcion;
    dureza;

    constructor(){
        this.puntuacion = 0;
        
        const boton = document.querySelector('form button[type="submit"]');
        boton.addEventListener("click", (evento) => this.analizar(evento));
    }


    analizar(evento){
        evento.preventDefault();
        this.puntuacion = 0;

        const formulario = evento.target.closest("form");

        const numero = formulario.querySelector('input[name="numeroEtapa"]').value;
        if (Number(numero) === 6) {
            this.puntuacion++;
        }

        const fecha = formulario.querySelector('input[name="fechaEtapa"]').value;
        if (fecha === "2026-08-27") {
            this.puntuacion++;
        }

        const salida = formulario.querySelector('select[name="salidaEtapa"]').value;
        if (salida === "Alcossebre") {
            this.puntuacion++;
        }

        const llegada = formulario.querySelector('select[name="llegadaEtapa"]').value;
        if (llegada === "Castelló") {
            this.puntuacion++;
        }

        const tipo = formulario.querySelector('input[name="tipoEtapa"]:checked');
        if (tipo !== null && tipo.value === "media-montana") {
            this.puntuacion++;
        }

        const marcados = formulario.querySelectorAll('input[name="hitos"]:checked');
        const valores = Array.from(marcados).map(casilla => casilla.value);
        if (valores.length === 2 && valores.includes("puerto") && valores.includes("sprint-intermedio")) {
            this.puntuacion++;
        }

        const longitud = formulario.querySelector('input[name="longitudEtapa"]').value;
        if (Number(longitud) === 177.5) {
            this.puntuacion++;
        }

        const desnivel = formulario.querySelector('input[name="desnivelEtapa"]').value;
        if (Number(desnivel) === 3080) {
            this.puntuacion++;
        }

        this.dureza = formulario.querySelector('input[name="durezaEtapa"]').value;
        this.descripcion = formulario.querySelector('textarea[name="descripcionEtapa"]').value;
        this.usuario = formulario.querySelector('input[name="nombreParticipante"]').value;

        this.calificar();
    }


    calificar(){

        const ant = document.querySelector("form+p");
        if (ant !== null) {                             
            ant.remove();                               
        }

        const parrafo = document.createElement("p");
        parrafo.textContent = this.usuario + " has obtenido " + this.puntuacion + " puntos, la dureza que has asignado a la etapa es " + this.dureza + " y tu descripción es " + this.descripcion;
        
        document.querySelector("form").insertAdjacentElement("afterend", parrafo);
    }
}

const juego = new Formulario();