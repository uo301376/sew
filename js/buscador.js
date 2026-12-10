"use strict";
class Buscador{
    lupa;
    entrada;

    constructor(){

        this.lupa = document.querySelector("search label img");
        this.entrada = document.querySelector("search input");

        this.lupa.addEventListener("click", this.buscar.bind(this));

        this.entrada.addEventListener("keypress", (evento) => {
            if (evento.key === "Enter") {
                this.buscar();
            }
        });
    }

    buscar(){
        this.limpiar_busqueda();

        const resultados = [];
        const texto = this.entrada.value.trim();

        if(texto !== ""){

            //1
            const regexp = new RegExp(texto, "gi");

            //2
            const recorrer = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            //3
            let nodo = recorrer.nextNode();

            //4
            while(nodo !== null){
                regexp.lastIndex = 0;
                if (regexp.test(nodo.textContent)) {
                    resultados.push(nodo);
                }
                nodo = recorrer.nextNode();
            }

            //5
            resultados.forEach(nodoEncontrado => {
                const partes = nodoEncontrado.textContent.split(new RegExp(`(${texto})`, "gi"));

                nodoEncontrado.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) {
                        return document.createTextNode(parte);
                    }
                    const marca = document.createElement("mark");
                    marca.textContent = parte;
                    return marca;
                }));
            });
        }
    }

    limpiar_busqueda(){
        const marcas = document.querySelectorAll("mark");

        marcas.forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });

        document.querySelector("body").normalize();
    }

}

const buscador = new Buscador();