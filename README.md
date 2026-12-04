# Desplegament d'aplicacions web (0614) · Servidors d'aplicacions

Codi dels laboratoris de servidors d'aplicacions del mòdul 0614
(CFGS DAW · Institut Vidal i Barraquer).

## Com descarregar-lo

Des de la màquina virtual Alpine:

```sh
su -c "apk add git"        # només la primera vegada
git clone https://github.com/rcervera/desplegament-0614-aplicacions.git
cd desplegament-0614-aplicacions
```

Si ja el tens clonat, actualitza'l amb `git pull`.

Sense git:

```sh
wget -O apps.zip https://github.com/rcervera/desplegament-0614-aplicacions/archive/refs/heads/main.zip
unzip apps.zip && cd desplegament-0614-aplicacions-main
```

## Laboratoris

| Carpeta | Laboratori |
|---|---|
| [`lab-nodejs-nginx`](lab-nodejs-nginx) | Node.js i Express: un servidor d'aplicacions darrere de Nginx |
