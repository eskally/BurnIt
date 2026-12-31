#!/bin/bash
# Pripravi Ubuntu za MPI program: namesti pakete, vklopi SSH in prevede program.
# Pozeni na obeh racunalnikih, na vsakem z drugim imenom.
#
# Zagon: bash namesti.sh racunalnik1
set -e
cd "$(dirname "$0")"

ime=$1
if [ -z "$ime" ]; then
    echo "Uporaba: bash namesti.sh racunalnik1" >&2
    exit 1
fi

# OpenMPI je v zbirki universe, ki na zagonskem USB kljucu morda ni vklopljena
if command -v add-apt-repository > /dev/null; then sudo add-apt-repository -y universe; fi
sudo apt-get update
sudo apt-get install -y g++ make pkg-config openmpi-bin libopenmpi-dev libhdf5-dev \
    python3-h5py openssh-server
sudo service ssh start

# USB kljuc da obema racunalnikoma isto ime, v izpisu pa ju moramo lociti
# ime velja do ponovnega zagona
if [ "$(hostname)" != "$ime" ]; then
    echo "127.0.1.1 $ime" | sudo tee -a /etc/hosts > /dev/null
    sudo hostname "$ime"
fi

mkdir -p ../podatki  # mape s podatki ni v gitu
make
echo "Pripravljeno: $ime, naslov: $(hostname -I)"
