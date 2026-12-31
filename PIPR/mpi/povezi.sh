#!/bin/bash
# Poveze dva racunalnika: nastavi SSH brez gesla, kopira program in naredi hostfile.
# Pozeni samo na prvem racunalniku, ko je namesti.sh koncan na obeh.
#
# Zagon: bash povezi.sh 192.168.1.20   (naslov drugega racunalnika)
set -e
cd "$(dirname "$0")"

drugi=$1
if [ -z "$drugi" ]; then
    echo "Uporaba: bash povezi.sh NASLOV_DRUGEGA_RACUNALNIKA" >&2
    exit 1
fi

# mpirun gesla ne more vpisati, zato se prijavi s kljucem
if [ ! -f ~/.ssh/id_ed25519 ]; then ssh-keygen -q -t ed25519 -N "" -f ~/.ssh/id_ed25519; fi
if ! ssh-copy-id -o StrictHostKeyChecking=accept-new "$drugi"; then
    echo "Napaka: povezava z $drugi ni uspela" >&2
    exit 1
fi

# program mora biti na obeh racunalnikih na istem mestu
make
ssh "$drugi" "mkdir -p '$PWD'"
scp -q klasifikacija "$drugi:$PWD/"

# naslov tega racunalnika v omrezju, v katerem je drugi
moj=$(ip route get "$drugi" | sed -n 's/.* src \([0-9.]*\).*/\1/p')
printf '%s slots=4\n%s slots=4\n' "$moj" "$drugi" > hostfile

imena=$(mpirun -np 2 --hostfile hostfile --map-by node hostname)
if [ "$(echo "$imena" | sort -u | wc -l)" -ne 2 ]; then
    echo "Napaka: MPI ne tece na dveh racunalnikih:" $imena >&2
    exit 1
fi
echo "Povezano:" $imena
