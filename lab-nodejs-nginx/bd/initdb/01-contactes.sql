-- S'executa només la primera vegada (volum de dades buit).
-- La base de dades "contactes" ja la crea MySQL a partir de MYSQL_DATABASE,
-- i l'usuari de l'aplicació a partir de MYSQL_USER / MYSQL_PASSWORD.
USE contactes;

CREATE TABLE IF NOT EXISTS contactes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  data_registre TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO contactes (nom, email) VALUES
  ('Núria Puig', 'nuria.puig@exemple.cat'),
  ('Jordi Ferrer', 'jordi.ferrer@exemple.cat');
