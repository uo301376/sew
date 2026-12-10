"use strict";
class Menu{
    boton;
    menu;

    constructor(){
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("nav");

        this.boton.addEventListener("click", () => this.desplegar());
    }

    desplegar(){

        const nav = document.querySelector("nav");
        const abierto = nav.classList.toggle("abierto");

        if (abierto) {
            this.boton.textContent = "x";
            this.boton.setAttribute("aria-expanded", "true");
            this.boton.setAttribute("aria-label", "Cerrar menú de navegación");
        } else {
            this.boton.textContent = "☰";
            this.boton.setAttribute("aria-expanded", "false");
            this.boton.setAttribute("aria-label", "Abrir menú de navegación");
        }
    }
}

const menu = new Menu();