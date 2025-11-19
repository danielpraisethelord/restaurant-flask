# Guía de Pruebas - Gestión de Productos

Guía completa para probar el módulo de gestión de productos del menú.

## 🎯 Objetivo

Validar que la interfaz de gestión de productos funcione correctamente para administradores, incluyendo CRUD completo, filtros, validaciones y restricciones de acceso.

---

## ⚙️ Prerequisitos

1. **Base de datos configurada:**
   ```bash
   psql -U postgres -d Restaurant -f create_tables.sql
   ```

2. **Aplicación en ejecución:**
   ```bash
   python app.py
   ```

3. **Credenciales de prueba:**
   - **Administrador:** PIN `9012`
   - **Gerente:** PIN `1234` (para probar restricción)
   - **Cajero:** PIN `5678` (para probar restricción)

---

## 📝 Casos de Prueba

### 1. Control de Acceso

#### Test 1.1: Acceso como Administrador ✅
**Pasos:**
1. Navegar a `http://localhost:5000`
2. Ingresar PIN: `9012`
3. En el dashboard, buscar card "Productos" (color naranja)
4. Click en "Productos"

**Resultado Esperado:**
- ✅ Se muestra la vista `/admin/productos`
- ✅ Tabla visible con productos
- ✅ Sin errores en consola

---

#### Test 1.2 Restricción Gerente ⛔
**Pasos:**
1. Cerrar sesión
2. Login con PIN: `1234` (Gerente)
3. Intentar acceder a `/admin/productos` directamente

**Resultado Esperado:**
- ✅ Página de error "No tiene permisos"
- ✅ Card de Productos NO visible en dashboard

---

#### Test 1.3: Restricción Cajero ⛔
**Pasos:**
1. Cerrar sesión
2. Login con PIN: `5678` (Cajero)
3. Intentar acceder a `/admin/productos` directamente

**Resultado Esperado:**
- ✅ Página de error "No tiene permisos"
- ✅ Card de Productos NO visible en dashboard

---

### 2. Visualización de Productos

#### Test 2.1: Carga Inicial
**Pasos:**
1. Login como Admin
2. Acceder a `/admin/productos`

**Resultado Esperado:**
- ✅ Tabla muestra todos los productos (27 precargados)
- ✅ Columnas visibles: Imagen, Nombre, Categoría, Precio, Costo, Margen, Estado, Acciones
- ✅ Imágenes se cargan correctamente
- ✅ Margen calculado: `((precio - costo) / precio) * 100`
- ✅ Estados con colores:
  - Verde: "Disponible"
  - Rojo: "Fuera de servicio"

---

#### Test 2.2: Cálculo de Margen
**Verificar productos de ejemplo:**
- **Coca Cola:** Precio $10, Costo $5 → Margen = 50% (verde)
- **Pizza Margarita:** Precio $30, Costo $15 → Margen = 50% (verde)

**Resultado Esperado:**
- ✅ Margen \u003e 40%: Color verde
- ✅ Margen 20-40%: Color amarillo
- ✅ Margen \u003c 20%: Color rojo

---

### 3. Filtros y Búsqueda

#### Test 3.1: Búsqueda por Nombre
**Pasos:**
1. En el input "Buscar", escribir: `pizza`

**Resultado Esperado:**
- ✅ Solo muestra "Pizza Margarita"
- ✅ Filtro case-insensitive (funciona con "PIZZA", "Pizza", "pizza")
- ✅ Sin hacer request al servidor (filtro local)

---

#### Test 3.2: Filtro por Categoría
**Pasos:**
1. Limpiar búsqueda
2. Select "Categoría" → Seleccionar "Bebidas"

**Resultado Esperado:**
- ✅ Solo muestra productos de categoría "Bebidas" (6 productos)
- ✅ Coca Cola, Pepsi, Café Americano, Jugo de Naranja, Agua Mineral, Limonada

---

#### Test 3.3: Filtro por Estado
**Pasos:**
1. Select "Estado" → "Fuera de servicio"

**Resultado Esperado:**
- ✅ Solo muestra "Tiramisu" (único producto fuera de servicio)

---

#### Test 3.4: Filtros Combinados
**Pasos:**
1. Categoría: "Postres"
2. Búsqueda: "chocolate"

**Resultado Esperado:**
- ✅ Muestra: "Pastel de Chocolate" y "Mousse de Chocolate"
- ✅ Filtros se aplican correctamente en combinación

---

#### Test 3.5: Estado Vacío
**Pasos:**
1. Búsqueda: `xyz123noexiste`

**Resultado Esperado:**
- ✅ Tabla se oculta
- ✅ Se muestra mensaje "No hay productos"
- ✅ Icono y texto visible

---

### 4. Crear Producto Nuevo

#### Test 4.1: Crear Producto Válido ✅
**Pasos:**
1. Click "Nuevo Producto"
2. Llenar formulario:
   - Nombre: `Producto de Prueba`
   - Categoría: `Bebidas`
   - Precio: `100.00`
   - Costo: `50.00`
   - Descripción: `Producto de testing`
   - Imagen: `https://via.placeholder.com/150`
   - Estado: Activado (disponible)
3. Click "Crear Producto"

**Resultado Esperado:**
- ✅ Alert "Producto creado correctamente"
- ✅ Modal se cierra
- ✅ Tabla se actualiza con nuevo producto
- ✅ Producto visible al final de la lista

---

#### Test 4.2: Validación Precio \u003c= Costo ⛔
**Pasos:**
1. Click "Nuevo Producto"
2. Llenar:
   - Nombre: Test
   - Categoría: Bebidas
   - Precio: `50.00`
   - Costo: `100.00` (mayor que precio)
3. Intentar guardar

**Resultado Esperado:**
- ✅ Alert rojo: "El precio debe ser mayor que el costo"
- ✅ Formulario NO se envía
- ✅ Modal permanece abierto

---

#### Test 4.3: Campos Requeridos Vacíos ⛔
**Pasos:**
1. Click "Nuevo Producto"
2. Dejar campos vacíos
3. Click "Crear Producto"

**Resultado Esperado:**
- ✅ Errores visibles bajo cada campo:
  - "El nombre es requerido"
  - "La categoría es requerida"
  - "El precio debe ser mayor a 0"
  - "El costo debe ser mayor a 0"

---

#### Test 4.4: Preview de Imagen
**Pasos:**
1. Click "Nuevo Producto"
2. Input URL imagen: `https://via.placeholder.com/200`

**Resultado Esperado:**
- ✅ Se muestra preview de imagen
- ✅ Imagen se carga en el formulario

---

### 5. Editar Producto

#### Test 5.1: Editar Producto Existente ✅
**Pasos:**
1. Click botón "✏️ Editar" en "Coca Cola"
2. Modal se abre con datos precargados
3. Modificar:
   - Precio: `12.00` (antes era 10.00)
4. Click "Actualizar Producto"

**Resultado Esperado:**
- ✅ Alert "Producto actualizado correctamente"
- ✅ Tabla actualizada con nuevo precio
- ✅ Margen recalculado automáticamente

---

#### Test 5.2: Cambiar Estado
**Pasos:**
1. Editar "Tiramisu"
2. Toggle estado a "Disponible" (estaba fuera de servicio)
3. Guardar

**Resultado Esperado:**
- ✅ Badge cambia de rojo a verde
- ✅ Estado actualizado en tabla

---

### 6. Duplicar Producto

#### Test 6.1: Duplicar Producto ✅
**Pasos:**
1. Click "📋 Duplicar" en "Pizza Margarita"
2. Confirmar en alert

**Resultado Esperado:**
- ✅ Alert "Producto duplicado correctamente"
- ✅ Nuevo producto creado: `Copia de Pizza Margarita`
- ✅ Mismo precio, costo, categoría que el original
- ✅ ID diferente

---

### 7. Eliminar Producto

#### Test 7.1: Eliminar Producto ✅
**Pasos:**
1. Click "🗑️ Eliminar" en producto de prueba
2. Confirmar en alert

**Resultado Esperado:**
- ✅ Alert de confirmación: "¿Estás seguro de eliminar...?"
- ✅ Al confirmar: "Producto eliminado correctamente"
- ✅ Producto desaparece de la tabla

---

#### Test 7.2: Cancelar Eliminación
**Pasos:**
1. Click "🗑️ Eliminar"
2. Click "Cancelar" en alert

**Resultado Esperado:**
- ✅ Producto NO se elimina
- ✅ Tabla sin cambios

---

### 8. Validaciones Backend

#### Test 8.1: Validación Precio \u003c= Costo (Backend) ⛔
**Usando Postman/Thunder Client:**

```http
POST http://localhost:5000/api/productos
Content-Type: application/json

{
  "nombre": "Test Backend",
  "categoria": "Bebidas",
  "precio": 20.00,
  "costo": 30.00,
  "status": "disponible"
}
```

**Resultado Esperado:**
- ✅ Status: 400 Bad Request
- ✅ Body: `{"success": false, "errors": {"precio": "El precio debe ser mayor que el costo"}}`

---

#### Test 8.2: Actualizar Producto (Backend)
```http
PUT http://localhost:5000/api/productos/1
Content-Type: application/json

{
  "precio": 15.00
}
```

**Resultado Esperado:**
- ✅ Status: 200
- ✅ Producto actualizado solo en precio
- ✅ Otros campos sin cambios

---

#### Test 8.3: Duplicar Producto (Backend)
```http
POST http://localhost:5000/api/productos/1/duplicar
```

**Resultado Esperado:**
- ✅ Status: 201
- ✅ Nuevo producto con nombre "Copia de {original}"

---

#### Test 8.4: Eliminar Producto (Backend)
```http
DELETE http://localhost:5000/api/productos/1
```

**Resultado Esperado:**
- ✅ Status: 200
- ✅ Mensaje: "Producto eliminado correctamente"

---

### 9. Seguridad

#### Test 9.1: XSS Prevention
**Pasos:**
1. Crear producto con nombre: `<script>alert('XSS')</script>`
2. Guardar

**Resultado Esperado:**
- ✅ Script NO se ejecuta
- ✅ Se muestra como texto escapado: `&lt;script&gt;...`

---

## ✅ Checklist de Verificación Final

- [ ] Control de acceso funciona (solo admin)
- [ ] Tabla muestra todos los productos
- [ ] Búsqueda en tiempo real funciona
- [ ] Filtros de categoría y estado funcionan
- [ ] Crear producto nuevo funciona
- [ ] Validación precio \u003e costo funciona (frontend y backend)
- [ ] Campos requeridos se validan
- [ ] Editar producto funciona
- [ ] Duplicar producto funciona
- [ ] Eliminar producto funciona
- [ ] Preview de imagen funciona
- [ ] Toggle de estado funciona
- [ ] Margen se calcula correctamente
- [ ] XSS prevention funciona
- [ ] Sin errores en consola del navegador
- [ ] Responsive en mobile/tablet

---

## 🐛 Problemas Conocidos

Ninguno reportado hasta el momento.

---

## 📞 Soporte

Si encuentras algún error:
1. Revisar consola del navegador (F12)
2. Revisar logs del servidor Flask
3. Verificar conexión a PostgreSQL

**Desarrollado para:** Sistema de Restaurante POS  
**Fecha:** Noviembre 2025
