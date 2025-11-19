from app.repositories.cliente_repository import ClienteRepository


class ClienteService:
    def __init__(self):
        self.repo = ClienteRepository()

    def crear_cliente(self, nombre, correo, telefono=None):
        """Crea un nuevo cliente"""
        # Verificar si ya existe el correo
        existente = self.repo.buscar_por_correo(correo)
        if existente:
            return {
                "success": False,
                "message": "Ya existe un cliente con ese correo",
            }, 400

        try:
            cliente = self.repo.create(
                nombre=nombre, correo=correo, telefono=telefono, puntos=0, activo=True
            )
            return {"success": True, "cliente": cliente.to_dict()}, 201
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al crear cliente: {str(e)}",
            }, 500

    def obtener_cliente(self, cliente_id):
        """Obtiene un cliente por ID"""
        cliente = self.repo.get_by_id(cliente_id)
        if not cliente:
            return {"success": False, "message": "Cliente no encontrado"}, 404
        return {"success": True, "cliente": cliente.to_dict()}, 200

    def listar_clientes(self, solo_activos=True):
        """Lista todos los clientes"""
        try:
            if solo_activos:
                clientes = self.repo.listar_activos()
            else:
                clientes = self.repo.get_all()
            return {
                "success": True,
                "clientes": [c.to_dict() for c in clientes],
            }, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al listar clientes: {str(e)}",
            }, 500

    def buscar_clientes(self, termino):
        """Busca clientes por nombre, correo o teléfono"""
        try:
            clientes = self.repo.buscar_por_nombre_o_correo(termino)
            return {
                "success": True,
                "clientes": [c.to_dict() for c in clientes],
            }, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al buscar clientes: {str(e)}",
            }, 500

    def actualizar_cliente(self, cliente_id, **datos):
        """Actualiza los datos de un cliente"""
        cliente = self.repo.get_by_id(cliente_id)
        if not cliente:
            return {"success": False, "message": "Cliente no encontrado"}, 404

        # Verificar si se quiere cambiar el correo y ya existe
        if "correo" in datos and datos["correo"] != cliente.correo:
            existente = self.repo.buscar_por_correo(datos["correo"])
            if existente:
                return {
                    "success": False,
                    "message": "Ya existe un cliente con ese correo",
                }, 400

        try:
            cliente_actualizado = self.repo.update(cliente_id, **datos)
            return {"success": True, "cliente": cliente_actualizado.to_dict()}, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al actualizar cliente: {str(e)}",
            }, 500

    def agregar_puntos(self, cliente_id, puntos):
        """Agrega puntos a un cliente"""
        try:
            cliente = self.repo.actualizar_puntos(cliente_id, puntos)
            if not cliente:
                return {"success": False, "message": "Cliente no encontrado"}, 404
            return {
                "success": True,
                "cliente": cliente.to_dict(),
                "mensaje": f"Se agregaron {puntos} puntos",
            }, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al agregar puntos: {str(e)}",
            }, 500

    def canjear_puntos(self, cliente_id, puntos):
        """Canjea puntos de un cliente"""
        cliente = self.repo.get_by_id(cliente_id)
        if not cliente:
            return {"success": False, "message": "Cliente no encontrado"}, 404

        if cliente.puntos < puntos:
            return {
                "success": False,
                "message": f"Puntos insuficientes. Disponibles: {cliente.puntos}",
            }, 400

        try:
            cliente_actualizado = self.repo.canjear_puntos(cliente_id, puntos)
            return {
                "success": True,
                "cliente": cliente_actualizado.to_dict(),
                "mensaje": f"Se canjearon {puntos} puntos",
            }, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al canjear puntos: {str(e)}",
            }, 500

    def calcular_puntos_por_compra(self, total_compra, porcentaje=5):
        """
        Calcula los puntos a otorgar por una compra
        Por defecto: 5% del total (cada peso = 0.05 puntos)
        """
        puntos = int(total_compra * (porcentaje / 100))
        return max(puntos, 0)  # Asegurar que no sea negativo

    def calcular_descuento_por_puntos(self, puntos_a_usar, valor_punto=1.0):
        """
        Calcula el descuento en dinero por puntos
        Por defecto: 1 punto = $1 peso
        """
        return puntos_a_usar * valor_punto

    def validar_canje_puntos(self, cliente_id, puntos_a_usar, total_compra):
        """
        Valida si el cliente puede usar los puntos solicitados
        Retorna: (success, message, descuento)
        """
        cliente = self.repo.get_by_id(cliente_id)
        if not cliente:
            return False, "Cliente no encontrado", 0

        if puntos_a_usar < 0:
            return False, "La cantidad de puntos debe ser positiva", 0

        if cliente.puntos < puntos_a_usar:
            return (
                False,
                f"Puntos insuficientes. Disponibles: {cliente.puntos}",
                0,
            )

        descuento = self.calcular_descuento_por_puntos(puntos_a_usar)

        if descuento > total_compra:
            return (
                False,
                f"El descuento (${descuento:.2f}) no puede ser mayor al total (${total_compra:.2f})",
                0,
            )

        return True, "Validación exitosa", descuento

    def buscar_cliente(self, correo=None, telefono=None):
        """Busca un cliente por correo o teléfono exacto"""
        try:
            cliente = None
            if correo:
                cliente = self.repo.buscar_por_correo(correo)
            elif telefono:
                cliente = self.repo.buscar_por_telefono(telefono)
            if cliente:
                return {"success": True, "cliente": cliente.to_dict()}, 200
            else:
                return {"success": False, "message": "Cliente no encontrado"}, 404
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al buscar cliente: {str(e)}",
            }, 500

    def obtener_historial_ordenes(self, cliente_id, fecha_inicio=None, fecha_fin=None):
        """Obtiene el historial de órdenes de un cliente"""
        try:
            ordenes = self.repo.obtener_historial_ordenes(
                cliente_id, fecha_inicio, fecha_fin
            )
            return {
                "success": True,
                "ordenes": [orden.to_dict() for orden in ordenes],
                "total": len(ordenes),
            }, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al obtener historial: {str(e)}",
            }, 500

    def obtener_estadisticas_cliente(self, cliente_id):
        """Obtiene estadísticas completas de un cliente"""
        try:
            stats = self.repo.obtener_estadisticas_cliente(cliente_id)
            if not stats:
                return {"success": False, "message": "Cliente no encontrado"}, 404
            return {"success": True, "estadisticas": stats}, 200
        except Exception as e:
            return {
                "success": False,
                "message": f"Error al obtener estadísticas: {str(e)}",
            }, 500
