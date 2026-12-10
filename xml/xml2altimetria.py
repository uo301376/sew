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

    def desnivel(self):
        return int(self.raiz.find(self.ns + "desnivel").text)

    def salida(self):
        nodo = self.raiz.find(self.ns + "salida")
        origen = self.raiz.find(self.ns + "origen").text
        longitud, latitud, altitud = self.leerCoordenadas(nodo)
        return Punto(origen, "salida", longitud, latitud, altitud, 0.0)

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
        return Punto(destino, "meta", longitud, latitud, altitud, distancia)

    def hitos(self):
        lista = []
        for hito in self.raiz.findall(self.ns + "hitos/" + self.ns + "hito"):
            nombre = hito.find(self.ns + "nombreHito").text
            tipoHito = hito.find(self.ns + "tipoHito").text
            distancia = float(hito.find(self.ns + "distanciaSalida").text)
            longitud, latitud, altitud = self.leerCoordenadas(hito)
            lista.append(Punto(nombre, tipoHito, longitud, latitud, altitud, distancia))
        return lista

    def puntosAnonimos(self):
        lista = []
        for punto in self.raiz.findall(self.ns + "pAnonimos/" + self.ns + "puntoAnonimo"):
            nodoNombre = punto.find(self.ns + "nombrePunto")
            # Solo se considera que tiene nombre si es un nombre real (una población),
            # no uno genérico como "Paso intermedio 1"
            if nodoNombre is not None and not nodoNombre.text.startswith("Paso intermedio"):
                nombre = nodoNombre.text
            else:
                nombre = None   # Punto anónimo sin nombre: solo sirve para dibujar el perfil
            distancia = float(punto.find(self.ns + "distanciaSalida").text)
            longitud, latitud, altitud = self.leerCoordenadas(punto)
            lista.append(Punto(nombre, "anonimo", longitud, latitud, altitud, distancia))
        return lista

    def todosLosPuntos(self):
        puntos = [self.salida()] + self.hitos() + self.puntosAnonimos() + [self.meta()]
        puntos.sort(key=lambda p: p.distancia)
        return puntos

class Svg:
    def __init__(self, ancho, alto, anchoMostrado):
        altoMostrado = round(alto / (ancho / anchoMostrado))
        self.raiz = ET.Element('svg', xmlns="http://www.w3.org/2000/svg", version="2.0",
                               viewBox="0 0 {} {}".format(ancho, alto),
                               width=str(anchoMostrado), height=str(altoMostrado))

    def addRect(self, x, y, ancho, alto, fill):
        ET.SubElement(self.raiz, 'rect', {
            'x': str(x), 'y': str(y), 'width': str(ancho), 'height': str(alto), 'fill': fill})

    def addLine(self, x1, y1, x2, y2, stroke, strokeWidth):
        ET.SubElement(self.raiz, 'line', {
            'x1': str(x1), 'y1': str(y1), 'x2': str(x2), 'y2': str(y2),
            'stroke': stroke, 'stroke-width': str(strokeWidth)})

    def addPolyline(self, points, stroke, strokeWidth, fill):
        ET.SubElement(self.raiz, 'polyline', {
            'points': points, 'stroke': stroke,
            'stroke-width': str(strokeWidth), 'fill': fill})

    def addPolygon(self, points, fill, stroke):
        ET.SubElement(self.raiz, 'polygon', {
            'points': points, 'fill': fill, 'stroke': stroke, 'stroke-width': '1'})

    def addCircle(self, cx, cy, r, fill):
        ET.SubElement(self.raiz, 'circle', {
            'cx': str(cx), 'cy': str(cy), 'r': str(r), 'fill': fill})

    def addText(self, texto, x, y, fontSize, style):
        ET.SubElement(self.raiz, 'text', {
            'x': str(x), 'y': str(y), 'font-family': 'Verdana',
            'font-size': str(fontSize), 'style': style}).text = texto

    def addTextoCentrado(self, texto, x, y, fontSize, fill, peso):
        ET.SubElement(self.raiz, 'text', {
            'x': str(x), 'y': str(y), 'font-family': 'Verdana',
            'font-size': str(fontSize), 'fill': fill, 'font-weight': peso,
            'text-anchor': 'middle'}).text = texto

    def addTextoVertical(self, texto, x, y, fontSize, fill, peso):
        # Texto girado -90 grados: se lee de abajo arriba y termina en (x, y)
        ET.SubElement(self.raiz, 'text', {
            'x': str(x), 'y': str(y), 'font-family': 'Verdana',
            'font-size': str(fontSize), 'fill': fill, 'font-weight': peso,
            'text-anchor': 'start',
            'transform': 'rotate(-90 {} {})'.format(x, y)}).text = texto

    def escribir(self, nombreArchivoSVG):
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoSVG, encoding='utf-8', xml_declaration=True)

# Poblaciones que aparecen en la altimetría del libro de ruta (nombre, km, altitud en m).
# No están en etapaEsquema.xml, así que se indican aquí para poder dibujarlas.
POBLACIONES_LIBRO_RUTA = [
    ("Alcalà de Xivert", 6.3, 151),
    ("Les Coves de Vinromà", 21.4, 182),
    ("La Torre d'en Doménec", 30.3, 303),
    ("Albocàsser", 52, 527),
    ("Benlloc", 79, 310),
    ("Cabanes", 93.3, 263),
    ("Benicàssim", 117, 16),
    ("Benicàssim", 141.8, 14),
]

class Altimetria:
    # Colores de los iconos, como en el libro de ruta
    COLOR_SALIDA = "#29ABE2"
    COLOR_META = "#E30613"
    COLOR_PUERTO = "#C2589F"
    COLOR_SPRINT = "#A6CE39"
    COLOR_BONIFICACION = "#7D4C9E"
    COLOR_TIERRA = "#F39200"

    def __init__(self, titulo, puntos, desnivel):
        self.titulo = titulo
        self.puntos = puntos
        self.desnivel = desnivel
        self.ancho = 1000
        self.alto = 680
        self.margenIzq = 90
        self.margenDer = 50
        self.yIcono = 335          # fila de iconos de los hitos
        self.yNombres = 312        # los nombres verticales terminan aquí (encima de los iconos)
        self.base = 580            # línea de 0 m
        self.techo = 380           # altura de la línea de 1000 m
        self.distanciaMax = puntos[-1].distancia
        self.altitudMax = 1000
        self.svg = Svg(self.ancho, self.alto, 640)
        self.poblaciones = [Punto(nombre, "poblacion", None, None, altitud, km)
                            for nombre, km, altitud in POBLACIONES_LIBRO_RUTA]

    def x(self, distancia):
        anchoUtil = self.ancho - self.margenIzq - self.margenDer
        return round(self.margenIzq + distancia * anchoUtil / self.distanciaMax, 1)

    def y(self, altitud):
        altoUtil = self.base - self.techo
        return round(self.base - float(altitud) * altoUtil / self.altitudMax, 1)

    def puntosConNombre(self):
        lista = [p for p in self.puntos if p.nombre is not None] + self.poblaciones
        lista.sort(key=lambda p: p.distancia)
        return lista

    def yPerfil(self, distancia):
        # Altura (en el dibujo) del perfil en un km cualquiera, interpolando entre los puntos del XML
        for anterior, siguiente in zip(self.puntos, self.puntos[1:]):
            if anterior.distancia <= distancia <= siguiente.distancia:
                tramo = siguiente.distancia - anterior.distancia
                t = 0 if tramo == 0 else (distancia - anterior.distancia) / tramo
                altitud = float(anterior.altitud) + t * (float(siguiente.altitud) - float(anterior.altitud))
                return self.y(altitud)
        return self.base

    def dibujarFondo(self):
        self.svg.addRect(0, 0, self.ancho, self.alto, "white")

    def dibujarPerfil(self):
        # Polilínea cerrada: recorre el perfil y vuelve por la base hasta el inicio
        points = ""
        for punto in self.puntos:
            points = points + "{},{} ".format(self.x(punto.distancia), self.y(punto.altitud))
        points = points + "{},{} ".format(self.x(self.distanciaMax), self.base)
        points = points + "{},{} ".format(self.x(0), self.base)
        points = points + "{},{}".format(self.x(0), self.y(self.puntos[0].altitud))
        self.svg.addPolyline(points, "#8B0000", 2, "#E2231A")

    def dibujarEscalaAltitud(self):
        for altitud in range(0, self.altitudMax + 1, 200):
            y = self.y(altitud)
            self.svg.addLine(self.margenIzq, y, self.x(self.distanciaMax), y, "lightgray", 1)
            self.svg.addText(str(altitud), self.margenIzq - 42, y + 4, 12, "")
        self.svg.addText("m", self.margenIzq - 42, self.techo - 14, 12, "")

    def desplazamientos(self):
        # Si un punto con nombre está muy cerca del siguiente, su icono y textos se apartan a la izquierda
        conNombre = self.puntosConNombre()
        lista = []
        for i, punto in enumerate(conNombre):
            if i + 1 < len(conNombre) and self.x(conNombre[i + 1].distancia) - self.x(punto.distancia) < 14:
                lista.append(-14)
            else:
                lista.append(0)
        return lista

    def dibujarEscalaDistancia(self):
        # Como en el libro de ruta: el km de cada punto con nombre, en vertical bajo el eje
        for punto, desp in zip(self.puntosConNombre(), self.desplazamientos()):
            x = self.x(punto.distancia)
            self.svg.addLine(x, self.base, x, self.base + 6, "black", 1)
            km = "{:g}".format(punto.distancia)
            self.svg.addTextoVertical(km, x + 4 + desp, self.base + 42, 11, "black", "normal")
        # Además, una marca cada 20 km donde no haya ya un punto con nombre cerca
        xsConNombre = [self.x(p.distancia) for p in self.puntosConNombre()]
        for km in range(20, int(self.distanciaMax), 20):
            x = self.x(km)
            if all(abs(x - xn) > 14 for xn in xsConNombre):
                self.svg.addLine(x, self.base, x, self.base + 6, "black", 1)
                self.svg.addTextoVertical(str(km), x + 4, self.base + 42, 11, "gray", "normal")
        self.svg.addText("km", self.x(self.distanciaMax) + 12, self.base + 16, 12, "")

    def dibujarEjes(self):
        self.svg.addLine(self.margenIzq, self.base, self.x(self.distanciaMax), self.base, "black", 2)
        self.svg.addLine(self.margenIzq, self.base, self.margenIzq, self.techo - 10, "black", 2)

    def dibujarIcono(self, punto, x):
        tipo = punto.tipo.lower()
        if tipo == "salida":
            self.dibujarEscudo(x, self.yIcono, self.COLOR_SALIDA, "S")
        elif tipo == "meta":
            self.dibujarEscudo(x, self.yIcono, self.COLOR_META, "M")
        elif "sprint" in tipo:
            self.svg.addCircle(x, self.yIcono, 12, self.COLOR_SPRINT)
            self.svg.addTextoCentrado("SP", x, self.yIcono + 4, 10, "white", "bold")
        elif "tierra" in tipo:
            self.svg.addCircle(x, self.yIcono, 12, self.COLOR_TIERRA)
            for dx, dy in [(-5, -4), (0, -4), (5, -4), (-3, 1), (3, 1), (0, 6)]:
                self.svg.addCircle(x + dx, self.yIcono + dy, 2, "#5A3A1A")
        else:
            categoria = tipo[0] if tipo[0].isdigit() else "E"
            self.dibujarEscudo(x, self.yIcono, self.COLOR_PUERTO, categoria)
            if "bonificaci" in tipo:
                self.dibujarEscudo(x, self.yIcono - 30, self.COLOR_BONIFICACION, "B")

    def dibujarEscudo(self, x, y, color, letra):
        puntos = "{},{} {},{} {},{} {},{} {},{}".format(
            x - 11, y - 12, x + 11, y - 12, x + 11, y + 5, x, y + 13, x - 11, y + 5)
        self.svg.addPolygon(puntos, color, "white")
        self.svg.addTextoCentrado(letra, x, y + 4, 13, "white", "bold")

    def dibujarNombres(self):
        for punto, desp in zip(self.puntosConNombre(), self.desplazamientos()):
            x = self.x(punto.distancia)
            yPerfil = self.yPerfil(punto.distancia)
            texto = "{} / {} m".format(punto.nombre, punto.altitud)
            if desp != 0:
                # Tramo inclinado para llevar la línea hasta la posición desplazada
                self.svg.addLine(x, self.yIcono + 30, x + desp, self.yIcono + 12, "black", 1)
                self.svg.addLine(x, yPerfil, x, self.yIcono + 30, "black", 1)
                yPerfil = self.yIcono + 12
                x = x + desp

            if punto.tipo in ("anonimo", "poblacion"):
                # Población: línea fina desde el perfil hacia arriba y nombre en vertical
                self.svg.addLine(x, yPerfil, x, self.yIcono - 14, "black", 1)
                self.svg.addTextoVertical(texto, x + 4, self.yNombres + 15, 11, "black", "normal")
            else:
                # Hito, salida o meta: línea desde el perfil hasta el icono, icono y nombre encima
                self.svg.addLine(x, yPerfil, x, self.yIcono, "black", 1)
                self.dibujarIcono(punto, x)
                yTexto = self.yNombres - 30 if "bonificaci" in punto.tipo.lower() else self.yNombres
                self.svg.addTextoVertical(texto, x + 4, yTexto, 11, "black", "bold")

    def dibujarTitulo(self):
        self.svg.addText(self.titulo, self.margenIzq, 25, 18, "font-weight: bold")

    def dibujarDesnivel(self):
        miles = "{:,}".format(self.desnivel).replace(",", ".")
        self.svg.addTextoCentrado("Desnivel positivo: {} m".format(miles),
                                  self.ancho / 2, self.alto - 15, 16, "black", "bold")

    def generar(self, nombreArchivoSVG):
        self.dibujarFondo()
        self.dibujarEscalaAltitud()
        self.dibujarPerfil()
        self.dibujarEjes()
        self.dibujarEscalaDistancia()
        self.dibujarNombres()
        self.dibujarTitulo()
        self.dibujarDesnivel()
        self.svg.escribir(nombreArchivoSVG)


if __name__ == "__main__":
    lector = LectorEtapa("etapaEsquema.xml")
    puntos = lector.todosLosPuntos()
    altimetria = Altimetria(lector.nombreEtapa(), puntos, lector.desnivel())
    altimetria.generar("altimetria.svg")
    print("Creado el archivo altimetria.svg")