# -*- coding: utf-8 -*-
"""
xml2kml.py
"""
import xml.etree.ElementTree as ET

class Punto:
    def __init__(self, nombre, tipo, longitud, latitud, altitud, distancia):
        self.nombre = nombre
        self.tipo = tipo
        self.longitud = longitud
        self.latitud = latitud
        self.altitud = altitud
        self.distancia = distancia

class LectorEtapa:
    def __init__(self, archivoXML):
        try:
            arbol = ET.parse(archivoXML)
        except IOError:
            print('No se encuentra el archivo ', archivoXML)
            exit()
        except ET.ParseError:
            print("Error procesando en el archivo XML = ", archivoXML)
            exit()
            
        self.raiz = arbol.getroot()
        self.ns = "{http://www.uniovi.es}"


    def nombreEtapa(self):
        return self.raiz.find(self.ns + "nombre").text

    def salida(self):
        nodo = self.raiz.find(self.ns + "salida")
        origen = self.raiz.find(self.ns + "origen").text
        longitud, latitud, altitud = self.leerCoordenadas(nodo)
        return Punto("Salida: " + origen, "salidaMeta", longitud, latitud, altitud, 0.0)

    def leerCoordenadas(self, nodo):                                        
        longitud = nodo.find(self.ns + "coordenadas/" + self.ns + "longitudGeo").text
        latitud = nodo.find(self.ns + "coordenadas/" + self.ns + "latitudGeo").text
        altitud = nodo.find(self.ns + "coordenadas/" + self.ns + "altitudGeo").text
        return longitud, latitud, altitud

    def meta(self):
        nodo = self.raiz.find(self.ns + "meta")
        destino = self.raiz.find(self.ns + "destino").text
        distancia = float(self.raiz.find(self.ns + "longitud").text)
        longitud, latitud, altitud = self.leerCoordenadas(nodo)
        return Punto("Meta: " + destino, "salidaMeta", longitud, latitud, altitud, distancia)

    def hitos(self):
        lista = []
        for hito in self.raiz.findall(self.ns + "hitos/" + self.ns + "hito"):
            nombre = hito.find(self.ns + "nombreHito").text
            tipoHito = hito.find(self.ns + "tipoHito").text
            distancia = float(hito.find(self.ns + "distanciaSalida").text)
            longitud, latitud, altitud = self.leerCoordenadas(hito)
            if "Sprint" in tipoHito:
                tipo = "sprint"
            else:
                tipo = "puerto"
            lista.append(Punto(nombre, tipo, longitud, latitud, altitud, distancia))
        return lista

    def puntosAnonimos(self):
        lista = []
        for punto in self.raiz.findall(self.ns + "pAnonimos/" + self.ns + "puntoAnonimo"):
            nodoNombre = punto.find(self.ns + "nombrePunto")
            if nodoNombre is not None:
                nombre = nodoNombre.text
            else:
                nombre = "Punto anónimo"
            distancia = float(punto.find(self.ns + "distanciaSalida").text)
            longitud, latitud, altitud = self.leerCoordenadas(punto)
            lista.append(Punto(nombre, "anonimo", longitud, latitud, altitud, distancia))
        return lista

    def todosLosPuntos(self):
        puntos = [self.salida()] + self.hitos() + self.puntosAnonimos() + [self.meta()]
        puntos.sort(key=lambda p: p.distancia)
        return puntos


class Kml:
    def __init__(self, nombre):
        self.raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc = ET.SubElement(self.raiz, 'Document')
        ET.SubElement(self.doc, 'name').text = nombre
        self.addEstilo("salidaMeta", "ff0000ff")
        self.addEstilo("puerto", "ff00ff00")
        self.addEstilo("sprint", "ffff0000")
        self.addEstilo("anonimo", "ff00ffff")

    def addEstilo(self, identificador, color):
        estilo = ET.SubElement(self.doc, 'Style', id=identificador)
        iconStyle = ET.SubElement(estilo, 'IconStyle')
        ET.SubElement(iconStyle, 'color').text = color
        icono = ET.SubElement(iconStyle, 'Icon')
        ET.SubElement(icono, 'href').text = "http://maps.google.com/mapfiles/kml/paddle/wht-blank.png"

    def addPlacemark(self, punto):
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = punto.nombre
        ET.SubElement(pm, 'description').text = "km {} - {} m".format(punto.distancia, punto.altitud)
        ET.SubElement(pm, 'styleUrl').text = "#" + punto.tipo
        point = ET.SubElement(pm, 'Point')
        ET.SubElement(point, 'coordinates').text = "{},{},{}".format(punto.longitud, punto.latitud, punto.altitud)

    def addLineString(self, nombre, puntos, color, ancho):
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        estilo = ET.SubElement(pm, 'Style')
        linea = ET.SubElement(estilo, 'LineStyle')
        ET.SubElement(linea, 'color').text = color
        ET.SubElement(linea, 'width').text = ancho
        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls, 'tessellate').text = "1"
        coordenadas = ""
        for punto in puntos:
            coordenadas = coordenadas + "{},{},{}\n".format(punto.longitud, punto.latitud, punto.altitud)
        ET.SubElement(ls, 'coordinates').text = coordenadas

    def escribir(self, nombreArchivoKML):
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoKML, encoding='utf-8', xml_declaration=True)

if __name__ == "__main__":
    lector = LectorEtapa("etapaEsquema.xml")
    puntos = lector.todosLosPuntos()

    kml = Kml("Planimetría - " + lector.nombreEtapa())
    kml.addLineString("Recorrido de la etapa", puntos, "ff0000ff", "4")
    for punto in puntos:
        kml.addPlacemark(punto)
    kml.escribir("etapa.kml")

    print("Creado el archivo etapa.kml con", len(puntos), "puntos")