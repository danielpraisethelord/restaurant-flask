-- Database: Restaurant
-- IMPORTANT: Create database with UTF-8 encoding first:
-- CREATE DATABASE "Restaurant" WITH ENCODING 'UTF8' LC_COLLATE='es_ES.UTF-8' LC_CTYPE='es_ES.UTF-8' TEMPLATE=template0;
-- Or for Windows: CREATE DATABASE "Restaurant" WITH ENCODING 'UTF8';

-- Connect to Restaurant database
-- \c Restaurant

-- Set client encoding to UTF-8
SET client_encoding = 'UTF8';

-- Create enum types
CREATE TYPE rol_enum AS ENUM ('gerente', 'cajero', 'administrador');
CREATE TYPE status_enum AS ENUM ('disponible', 'fuera de servicio');

-- Create empleado table
CREATE TABLE IF NOT EXISTS empleado (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    rol rol_enum NOT NULL,
    codigo VARCHAR(4) UNIQUE NOT NULL,
    CONSTRAINT codigo_length CHECK (char_length(codigo) = 4),
    CONSTRAINT codigo_numeric CHECK (codigo ~ '^[0-9]{4}$')
);

-- Create producto table
CREATE TABLE IF NOT EXISTS producto (
    id SERIAL PRIMARY KEY,
    categoria VARCHAR(100) NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    costo NUMERIC(10, 2) NOT NULL,
    precio NUMERIC(10, 2) NOT NULL,
    descripcion TEXT,
    img VARCHAR(500),
    status status_enum NOT NULL DEFAULT 'disponible'
);

-- Create indexes for better performance
CREATE INDEX idx_empleado_codigo ON empleado(codigo);
CREATE INDEX idx_producto_categoria ON producto(categoria);
CREATE INDEX idx_producto_status ON producto(status);

-- Insert sample data (optional)
-- Sample employees
INSERT INTO empleado (nombre, rol, codigo) VALUES
    ('Juan Pérez', 'gerente', '1234'),
    ('María García', 'cajero', '5678'),
    ('Carlos López', 'administrador', '9012'),
    ('Ana Martínez', 'cajero', '3456')
ON CONFLICT (codigo) DO NOTHING;

-- Sample products
INSERT INTO producto (categoria, nombre, costo, precio, descripcion, img, status) VALUES
    -- Bebidas
    ('Bebidas', 'Coca Cola', 5.00, 10.00, 'Refresco de cola 500ml', 'https://upload.wikimedia.org/wikipedia/commons/e/e8/15-09-26-RalfR-WLC-0098_-_Coca-Cola_glass_bottle_%28Germany%29.jpg', 'disponible'),
    ('Bebidas', 'Pepsi', 5.00, 10.00, 'Refresco de cola 500ml', 'https://i5.walmartimages.com/asr/9f3604f6-37cf-487b-97d0-14f5202fdba9.57e521c68efbb8b14863f26f88de751d.jpeg?odnHeight=612&odnWidth=612&odnBg=FFFFFF', 'disponible'),
    ('Bebidas', 'Café Americano', 3.00, 8.00, 'Café americano caliente', 'https://cdn.recetasderechupete.com/wp-content/uploads/2023/11/Cafe-americano-portada.jpg', 'disponible'),
    ('Bebidas', 'Jugo de Naranja', 4.00, 9.00, 'Jugo de naranja natural', 'https://www.zuvamesa.com/imagenes/cuanto-azucar-tiene-un-zumo-de-naranja-natural.jpg', 'disponible'),
    ('Bebidas', 'Agua Mineral', 2.00, 5.00, 'Agua mineral 500ml', 'https://hebmx.vtexassets.com/arquivos/ids/602457-800-800?v=638497758285600000&width=800&height=800&aspect=true', 'disponible'),
    ('Bebidas', 'Limonada', 3.50, 7.00, 'Limonada natural con hielo', 'https://images.unsplash.com/photo-1523677011783-c91d1bbe2fdc?w=200&h=200&fit=crop', 'disponible'),
    
    -- Entradas
    ('Entradas', 'Nachos con Queso', 8.00, 15.00, 'Nachos crujientes con queso derretido', 'https://www.bekiacocina.com/images/cocina/0000/607-h.jpg', 'disponible'),
    ('Entradas', 'Aros de Cebolla', 7.00, 12.00, 'Aros de cebolla empanizados', 'https://mylatinatable.com/wp-content/uploads/2016/01/foto-heroe-1024x693.jpg', 'disponible'),
    ('Entradas', 'Alitas de Pollo', 10.00, 18.00, 'Alitas de pollo con salsa BBQ', 'https://sweetysalado.com/wp-content/uploads/2024/10/DSC_0966.jpg', 'disponible'),
    ('Entradas', 'Palitos de Queso', 9.00, 16.00, 'Palitos de queso mozzarella empanizados', 'https://imag.bonviveur.com/fingers-de-queso.jpg', 'disponible'),
    ('Entradas', 'Sopa del Día', 6.00, 11.00, 'Sopa casera del día', 'https://www.hola.com/horizon/landscape/a79610c4b69f-adobestock314546798portada.jpg', 'disponible'),
    ('Entradas', 'Ensalada César', 7.50, 14.00, 'Ensalada César con pollo', 'https://www.goodnes.com/sites/g/files/jgfbjl321/files/srh_recipes/755f697272cbcdc6e5df2adb44b1b705.jpg', 'disponible'),
    
    -- Plato Fuerte
    ('Plato Fuerte', 'Hamburguesa Clásica', 12.00, 25.00, 'Hamburguesa con queso, lechuga y tomate', 'https://assets.tmecosys.com/image/upload/t_web_rdp_recipe_584x480/img/recipe/ras/Assets/FBB73F91-2A4F-475E-BB25-CE12D72C9D19/Derivates/d1eddcbc-5604-4592-bb85-1ef70ee15f96.jpg', 'disponible'),
    ('Plato Fuerte', 'Pizza Margarita', 15.00, 30.00, 'Pizza con queso mozzarella y albahaca', 'https://assets.tmecosys.com/image/upload/t_web_rdp_recipe_584x480/img/recipe/ras/Assets/5802fab5-fdce-468a-a830-43e8001f5a72/Derivates/c00dc34a-e73d-42f0-a86e-e2fd967d33fe.jpg', 'disponible'),
    ('Plato Fuerte', 'Pasta Carbonara', 14.00, 28.00, 'Pasta con tocino y crema', 'https://d1uz88p17r663j.cloudfront.net/original/b0cc0cdd37a9f4a9a3c49acdadf1d543_pasta-carbonada.png', 'disponible'),
    ('Plato Fuerte', 'Pechuga a la Plancha', 16.00, 32.00, 'Pechuga de pollo a la plancha con vegetales', 'https://storage.googleapis.com/avena-recipes-v2/2024/09/1725646511178.jpeg', 'disponible'),
    ('Plato Fuerte', 'Tacos al Pastor', 10.00, 20.00, 'Tacos al pastor con piña', 'https://comedera.com/wp-content/uploads/sites/9/2017/08/tacos-al-pastor-receta.jpg', 'disponible'),
    ('Plato Fuerte', 'Filete de Res', 20.00, 45.00, 'Filete de res a la parrilla', 'https://i.blogs.es/d7b0f2/dap-1---2023-04-18t095651.278/840_560.jpg', 'disponible'),
    ('Plato Fuerte', 'Pescado a la Veracruzana', 18.00, 35.00, 'Pescado con salsa veracruzana', 'https://i.pinimg.com/736x/51/d9/c2/51d9c2d91243fbdc44c19218cb137696.jpg', 'disponible'),
    ('Plato Fuerte', 'Lasagna', 13.00, 26.00, 'Lasagna casera con carne y queso', 'https://newmansown.com/wp-content/uploads/2022/03/Homemade-lasagna.png', 'disponible'),
    
    -- Postres
    ('Postres', 'Pastel de Chocolate', 8.00, 16.00, 'Rebanada de pastel de chocolate', 'https://imag.bonviveur.com/tarta-de-chocolate-y-fresas-naturales.jpg', 'disponible'),
    ('Postres', 'Flan Napolitano', 6.00, 12.00, 'Flan casero con caramelo', 'https://www.recetasnestle.com.mx/sites/default/files/srh_recipes/54c6cbcbc6d611e056122d64560cd9c1.jpg', 'disponible'),
    ('Postres', 'Helado de Vainilla', 5.00, 10.00, 'Helado de vainilla artesanal', 'https://gourmet.iprospect.cl/wp-content/uploads/2016/09/Helado_Vainilla-web.jpg', 'disponible'),
    ('Postres', 'Brownie con Helado', 7.00, 14.00, 'Brownie caliente con helado', 'https://mandolina.co/wp-content/uploads/2020/11/brownie-con-helado-destacada.jpg', 'disponible'),
    ('Postres', 'Cheesecake', 9.00, 18.00, 'Cheesecake de fresa', 'https://images.aws.nestle.recipes/resized/d4917ccb16caf919977f31449bf1eb6c_no_bake_cheesecake_rn_1200_628.jpg', 'disponible'),
    ('Postres', 'Mousse de Chocolate', 6.50, 13.00, 'Mousse de chocolate suave', 'https://www.recetasnestlecam.com/sites/default/files/srh_recipes/369562012750bd46ceaeef5d59a23229.jpg', 'disponible'),
    ('Postres', 'Tiramisu', 8.50, 17.00, 'Tiramisu italiano tradicional', 'https://recetasdecocina.elmundo.es/wp-content/uploads/2022/08/tiramisu-postre-italiano.jpg', 'fuera de servicio');

