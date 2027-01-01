# make        prevede program
# make test   pozene teste
# make clean  izbrise preveden program
CXX = mpicxx
# opuscenega C++ vmesnika za MPI ne uporabljamo, v OpenMPI 4 pa sprozi opozorila
CXXFLAGS = -O2 -Wall -Wextra -DOMPI_SKIP_MPICXX
HDF5 = $(shell pkg-config --cflags --libs hdf5)
PROGRAM = klasifikacija

$(PROGRAM): klasifikacija.cpp
	$(CXX) $(CXXFLAGS) -o $@ $< $(HDF5)

.PHONY: test clean
test:
	python3 -m unittest discover -s testi

clean:
	rm -f $(PROGRAM)
