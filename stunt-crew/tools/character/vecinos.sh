#!/bin/bash
# Vecinos de la calle. uso: vecinos.sh <assets_dir> <out_dir> <python> <font>
A=$1; O=$2; PY=$3; export FONT=$4; HERE=$(dirname "$0"); PUB=$HERE/../../public/assets/cast; M=macrodetails
one() { id=$1; shift; env "$@" $PY -I $HERE/build.py $A $O/c_$id > $O/c_$id.log 2>&1 && mkdir -p $PUB/$id && cp $O/c_$id/*.{jpg,webp} $PUB/$id/ && rm -f $PUB/$id/shoes_n.jpg && npx gltfpack -i $O/c_$id/crew.glb -o $PUB/$id/crew.glb -cc -kv -km -kn -vtf -vp 16 -vn 10 >/dev/null && echo "listo $id" || echo "FALLO $id"; }
F="$M/universal-female-young-averagemuscle-averageweight" ; FO="$M/universal-female-old-averagemuscle"; MO="$M/universal-male-old-averagemuscle"; MY="$M/universal-male-young-averagemuscle"
one tono SHAPE="$M/caucasian-male-old:.4,$M/caucasian-male-young:.6,$MO-averageweight:.5,$MY-averageweight:.5,head/head-square:.6" OUTFIT=male_worksuit01 SHOES=shoes05 HAIR=short01 SKIN=skin_middleage_caucasian_male.jpg BROW=eyebrow009 EYES=eyes_brown.png &
one amparo SHAPE="$M/asian-female-old:.7,$M/caucasian-female-old:.3,$FO-averageweight:1,head/head-round:.4,head/head-age-incr:.3" OUTFIT=female_casualsuit02 SHOES=shoes02 HAIR=rehmanpolanski_hair_bun_brown SKIN=skin_old_asian_female.jpg BROW=eyebrow006 EYES=eyes_darkbrown.png TINT=.7,.85,.75 &
one iker SHAPE="$M/asian-male-young:.8,$M/caucasian-male-young:.2,$MY-minweight:.5,$MY-averageweight:.5,head/head-oval:.6" OUTFIT=male_casualsuit01 SHOES=shoes04 HAIR=short04 SKIN=skin_young_asian_male.jpg BROW=eyebrow008 EYES=eyes_brown.png &
one yoli SHAPE="$M/caucasian-female-young:1,$F:1,head/head-heart:.4" OUTFIT=female_elegantsuit01 SHOES=shoes02 HAIR=long01 SKIN=skin_young_caucasian_female2.jpg BROW=eyebrow010 EYES=eyes_bluegreen.png &
wait
one bruno SHAPE="$M/african-male-young:1,$MY-averageweight:1,head/head-square:.4" OUTFIT=male_casualsuit03 SHOES=shoes04 HAIR=afro01 SKIN=skin_young_african_male.jpg BROW=eyebrow007 EYES=eyes_darkbrown.png &
one salva SHAPE="$M/asian-male-old:.8,$M/caucasian-male-old:.2,$MO-averageweight:.6,$MO-maxweight:.4,head/head-round:.5,head/head-age-incr:.4" OUTFIT=male_casualsuit04 SHOES=shoes05 HAIR=short03 SKIN=skin_old_asian_male.jpg BROW=eyebrow009 EYES=eyes_blackbrown.png &
one marga SHAPE="$M/caucasian-female-old:.4,$M/caucasian-female-young:.6,$FO-averageweight:.5,$F:.5,head/head-oval:.4" OUTFIT=toigo_dress_with_tiered_skirt SHOES=shoes02 HAIR=braid01 SKIN=skin_middleage_caucasian_female.jpg BROW=eyebrow005 EYES=eyes_green.png TINT=.75,.9,.7 &
one samir SHAPE="$M/african-male-old:.5,$M/african-male-young:.5,$MO-averageweight:1,head/head-rectangular:.5" OUTFIT=male_elegantsuit01 SHOES=shoes05 HAIR=short02 SKIN=skin_middleage_african_male.jpg BROW=eyebrow007 EYES=eyes_brown.png &
wait
