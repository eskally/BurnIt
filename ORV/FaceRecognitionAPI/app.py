# 1. Uvozi potrebne dele iz knjižnice Flask
from flask import Flask, jsonify

# 2. Ustvari instanco (objekt) Flask aplikacije
app = Flask(__name__) # '__name__' pove Flasku, kje iskati vire

# 3. Definiraj prvo "pot" (route) - kaj se zgodi, ko nekdo obišče korenski naslov ('/')
@app.route('/')
def index():
    # Ta funkcija preprosto vrne niz znakov kot odgovor
    return "Hello from the ORV Face Recognition API!"

# 4. Definiraj pot za preverjanje "zdravja" API-ja ('/health')
#    Metoda GET pomeni, da samo zahtevamo podatke.
@app.route('/health', methods=['GET'])
def health_check():
    # Vrnemo strukturiran JSON odgovor s statusom 200 OK
    return jsonify({"status": "OK", "message": "ORV API is running"}), 200

# 5. Blok kode, ki se izvede samo, če to datoteko zaženemo direktno
#    (npr. z ukazom 'python app.py')
if __name__ == '__main__':
    # Zaženi vgrajeni Flask razvojni strežnik
    app.run(
        host='0.0.0.0',   # Poslušaj na vseh omrežnih vmesnikih (pomembno za Docker in dostop iz drugih naprav)
        port=5001,        # Uporabi vrata 5001 (da se izogneš konfliktu s privzetimi 5000)
        debug=True        # Vklopi način za razhroščevanje (samodejno ponovno naloži ob spremembah, prikaže podrobnejše napake - NE UPORABLJAJ V PRODUKCIJI!)
    )