FROM ubuntu:24.04

# python3-h5py potrebujejo samo testi
RUN apt-get update && apt-get install -y --no-install-recommends \
        g++ make pkg-config openmpi-bin libopenmpi-dev libhdf5-dev python3-h5py \
    && rm -rf /var/lib/apt/lists/*

# OpenMPI noce teci kot root, zato naredimo navadnega uporabnika
RUN useradd --create-home mpi
USER mpi
WORKDIR /home/mpi/app
COPY --chown=mpi . .
RUN make

CMD ["mpirun", "-np", "4", "./klasifikacija", "/podatki/vadbe.csv", "/podatki/rezultati.h5"]
