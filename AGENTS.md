# Contexto del Proyecto: Red de Inteligencia Acústica Distribuida

## Objetivo del Proyecto
Desplegar nodos perimetrales de Edge Computing (con TinyML) en entornos urbanos para detectar en tiempo real eventos acústicos anómalos (ej. disparos, rotura de vidrios). El sistema valida el evento mediante evidencia visual orientada mecánicamente y notifica a las autoridades, reduciendo drásticamente el uso de ancho de banda al procesar la inferencia localmente y no transmitir audio continuo.

## Arquitectura de la Capa de Apoyo a Servicios (Backend)
Diseñada bajo un enfoque modular orientado a eventos para fusionar dos flujos asíncronos: telemetría crítica ultraligera y archivos multimedia pesados.

* **Entorno y Orquestación:** Ecosistema contenedorizado (Docker y `docker-compose`) desplegado en la nube pública.
* **Núcleo de Procesamiento:** Node.js con Express.js, ideal para alta concurrencia de I/O no bloqueante.
* **Mensajería IoT:** Broker MQTT (Eclipse Mosquitto) para la conexión directa con los microcontroladores perimetrales.
* **Persistencia de Datos:** PostgreSQL con la extensión PostGIS para almacenar registros y resolver consultas geoespaciales.
* **Almacenamiento de Objetos:** Servicio compatible con S3 para guardar los archivos binarios (imágenes/video).
* **Proxy y Red:** Nginx como proxy inverso para la terminación SSL/TLS de las conexiones HTTPS y WSS.

## ⚙Capacidades y Lógica de Negocio
* **Fusión de Datos Híbridos:** Empareja alertas JSON de 50 bytes (recibidas vía MQTT) con evidencia visual pesada (BLOBs recibidos vía HTTP POST) usando identificadores de nodo y estampas de tiempo.
* **Actualizaciones en Tiempo Real:** Implementa un puente MQTT sobre WebSockets para reflejar eventos instantáneamente en el panel del cliente sin requerir *long-polling*.
* **Pipeline de Aprendizaje Federado:** Servicio en segundo plano que agrega los pesos neuronales ajustados enviados por los nodos y redistribuye la cabecera clasificatoria actualizada de la IA a través del Broker MQTT (mensajes retenidos).
* **Seguridad Transversal:** * API asegurada mediante tokens JWT y flujos OAuth2 (roles: nodo, operador, administrador).
    * Conexiones IoT estrictamente bajo TLS 1.2+ (MQTTS en puerto 8883) con autenticación mutua (mTLS) vía certificados X.509.
    * Listas de control de acceso (ACL) por tópico MQTT y limitación de tasa (Rate Limiting).
    * Cifrado en reposo tanto en disco (PostgreSQL) como en los buckets (S3).
