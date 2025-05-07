from flask import Flask, jsonify

# Ustvari instanco (objekt) Flask aplikacije
app = Flask(__name__) 

# Definira prvo "pot" (route) - kaj se zgodi, ko nekdo obišče korenski naslov ('/')
@app.route('/')
def index():
    return "Hello from the ORV Face Recognition API!"

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "OK", "message": "ORV API is running"}), 200

if __name__ == '__main__':
    # Zaženi vgrajeni Flask razvojni strežnik
    app.run(
        host='0.0.0.0',   # Poslušaj na vseh omrežnih vmesnikih (pomembno za Docker in dostop iz drugih naprav)
        port=5001,        # Uporabi vrata 5001 (da se izogneš konfliktu s privzetimi 5000)
        debug=True        # Vklopi način za razhroščevanje (samodejno ponovno naloži ob spremembah, prikaže podrobnejše napake - NE UPORABLJAJ V PRODUKCIJI!)
    )