#!/bin/bash
# Los personajes secundarios. uso: cast.sh <assets_dir> <out_dir> <python> <font>
A=$1; O=$2; PY=$3; export FONT=$4; HERE=$(dirname "$0"); PUB=$HERE/../../public/assets/cast; M=macrodetails
one() { id=$1; shift; env "$@" $PY -I $HERE/build.py $A $O/c_$id > $O/c_$id.log 2>&1 && mkdir -p $PUB/$id && cp $O/c_$id/*.{jpg,webp} $PUB/$id/ && rm -f $PUB/$id/shoes_n.jpg && npx gltfpack -i $O/c_$id/crew.glb -o $PUB/$id/crew.glb -cc -kv -km -kn -vtf -vp 16 -vn 10 >/dev/null && echo "listo $id" || echo "FALLO $id"; }
F="$M/universal-female-young-averagemuscle-averageweight" ; FO="$M/universal-female-old-averagemuscle"; MO="$M/universal-male-old-averagemuscle"; MY="$M/universal-male-young-averagemuscle"
one nela SHAPE="$M/asian-female-young:.6,$M/caucasian-female-young:.4,$F:1,head/head-oval:.5" OUTFIT=female_sportsuit01 SHOES=shoes04 HAIR=ponytail01 SKIN=skin_young_asian_female.jpg BROW=eyebrow010 EYES=eyes_brown.png &
one paco SHAPE="$M/caucasian-male-old:.55,$M/caucasian-male-young:.45,$MO-maxweight:.6,$MY-maxweight:.4,head/head-round:.6,head/head-fat-incr:.5" OUTFIT=male_casualsuit05 SHOES=shoes04 HAIR=short03 SKIN=skin_middleage_caucasian_male.jpg BROW=eyebrow009 EYES=eyes_brownlight.png &
wait
one encarna SHAPE="$M/african-female-old:.5,$M/african-female-young:.5,$FO-averageweight:.5,$F:.5,head/head-square:.4,head/head-age-incr:.2" OUTFIT=female_casualsuit02 SHOES=shoes02 HAIR=culturalibre_hair_02 SKIN=skin_middleage_african_female.jpg BROW=eyebrow006 EYES=eyes_darkbrown.png &
one remedios SHAPE="$M/caucasian-female-old:1,$FO-maxweight:.6,$FO-averageweight:.4,head/head-round:.5,head/head-age-incr:.6" OUTFIT=aethelraed_flapper_dress SHOES=shoes02 HAIR=toigo_curled_under_bob SKIN=skin_old_caucasian_female.jpg BROW=eyebrow005 EYES=eyes_lightblue.png TINT=1,.62,.7 &
wait
one conde SHAPE="$M/caucasian-male-old:.8,$M/caucasian-male-young:.2,$MO-minweight:.6,$MO-averageweight:.4,head/head-rectangular:.6,head/head-age-incr:.3" OUTFIT=toigo_suit_with_jacket_and_bowtie SHOES=shoes05 HAIR=short04 SKIN=skin_old_caucasian_male.jpg BROW=eyebrow007 EYES=eyes_ice.png &
one nuri SHAPE="$M/african-female-young:.45,$M/caucasian-female-young:.55,$F:1,head/head-diamond:.5" OUTFIT=female_casualsuit01 SHOES=shoes04 HAIR=afro01 SKIN=skin_young_african_female.jpg BROW=eyebrow012 EYES=eyes_green.png &
wait
one gaspar SHAPE="$M/asian-male-old:.3,$M/caucasian-male-old:.7,$MO-maxweight:.7,$MO-averageweight:.3,head/head-square:.7,head/head-age-incr:.4" OUTFIT=male_casualsuit06 SHOES=shoes05 HAIR=short01 SKIN=skin_old_caucasian_male.jpg BROW=eyebrow009 EYES=eyes_deepblue.png TINT=.62,.74,1 &
one lumbreras SHAPE="$M/asian-female-old:.5,$M/caucasian-female-old:.5,$FO-minweight:.6,$FO-averageweight:.4,head/head-oval:.6" OUTFIT=toigo_female_double-breasted_suit SHOES=shoes02 HAIR=toigo_blunt_bob_with_bangs SKIN=skin_middleage_asian_female.jpg BROW=eyebrow001 EYES=eyes_blackbrown.png &
wait
one ledesma SHAPE="$M/caucasian-male-old:.4,$M/caucasian-male-young:.6,$MY-minweight:.4,$MY-averageweight:.6,head/head-invertedtriangular:.5" OUTFIT=toigo_male_double-breasted_suit SHOES=shoes05 HAIR=short02 SKIN=skin_middleage_caucasian_male.jpg BROW=eyebrow008 EYES=eyes_grey.png TINT=.75,.7,.62 &
( $PY -I $HERE/build.py $A $O/c_main > $O/c_main.log 2>&1 && cp $O/c_main/outfit_c.jpg $HERE/../../public/assets/crew/outfit_c.jpg && echo "listo principal" ) &
wait
