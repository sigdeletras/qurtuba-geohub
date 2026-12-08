## comprobaciones previas,

git fetch origin --prune
git switch master
git pull --ff-only origin master

## copia local como la remota de la rama tienen el mismo contenido que el commit integrado 

git diff --exit-code feat/visor-mediciones-3d-pnoa 6bf70f0
git diff --exit-code origin/feat/visor-mediciones-3d-pnoa 6bf70f0

## Si ambos comandos terminan sin diferencias y con código de salida 0, bórralas:
git push origin --delete feat/visor-mediciones-3d-pnoa
git branch -D feat/visor-mediciones-3d-pnoa
