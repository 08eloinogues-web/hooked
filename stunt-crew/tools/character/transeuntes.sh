#!/bin/bash
# Gente que pasa por la calle, sin nombre. uso: transeuntes.sh <assets_dir> <out_dir> <python> <font>
A=$1; O=$2; PY=$3; export FONT=$4; HERE=$(dirname "$0"); PUB=$HERE/../../public/assets/cast; M=macrodetails
one() { id=$1; shift; env "$@" $PY -I $HERE/build.py $A $O/c_$id > $O/c_$id.log 2>&1 && mkdir -p $PUB/$id && cp $O/c_$id/*.{jpg,webp} $PUB/$id/ && rm -f $PUB/$id/shoes_n.jpg && npx gltfpack -i $O/c_$id/crew.glb -o $PUB/$id/crew.glb -cc -kv -km -kn -vtf -vp 16 -vn 10 >/dev/null && echo "listo $id" || echo "FALLO $id"; }
F="$M/universal-female-young-averagemuscle-averageweight" ; FO="$M/universal-female-old-averagemuscle"; MO="$M/universal-male-old-averagemuscle"; MY="$M/universal-male-young-averagemuscle"
one paseante0 SHAPE="$M/caucasian-female-young:.6,$M/african-female-young:.4,$F:1,head/head-oval:.5" OUTFIT=female_casualsuit01 SHOES=shoes04 HAIR=ponytail01 SKIN=skin_young_african_female.jpg BROW=eyebrow010 EYES=eyes_brown.png &
one paseante1 SHAPE="$M/caucasian-male-young:1,$MY-averageweight:1,head/head-rectangular:.4" OUTFIT=male_casualsuit02 SHOES=shoes04 HAIR=short03 SKIN=skin_young_caucasian_male.jpg BROW=eyebrow009 EYES=eyes_bluegreen.png &
one paseante2 SHAPE="$M/caucasian-male-old:1,$MO-averageweight:.6,$MO-minweight:.4,head/head-oval:.5,head/head-age-incr:.5" OUTFIT=male_elegantsuit01 SHOES=shoes05 HAIR=short02 SKIN=skin_old_caucasian_male.jpg BROW=eyebrow007 EYES=eyes_brown.png TINT=1.1,.95,.75 &
wait
one paseante3 SHAPE="$M/asian-female-young:1,$F:1,head/head-heart:.5" OUTFIT=female_sportsuit01 SHOES=shoes04 HAIR=bob01 SKIN=skin_young_asian_female.jpg BROW=eyebrow006 EYES=eyes_darkbrown.png &
one paseante4 SHAPE="$M/african-male-young:.7,$M/asian-male-young:.3,$MY-averageweight:1,head/head-round:.4" OUTFIT=male_casualsuit05 SHOES=shoes04 HAIR=short04 SKIN=skin_middleage_african_male.jpg BROW=eyebrow008 EYES=eyes_darkbrown.png &
one paseante5 SHAPE="$M/caucasian-female-old:1,$FO-averageweight:.6,$FO-maxweight:.4,head/head-round:.5,head/head-age-incr:.4" OUTFIT=female_casualsuit02 SHOES=shoes02 HAIR=short01 SKIN=skin_old_caucasian_female.jpg BROW=eyebrow005 EYES=eyes_green.png TINT=.85,.7,.9 &
wait
