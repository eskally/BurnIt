import cv2
import os

def preprocess_images(input_dir="data", output_dir="processed"):
    # Sprehod po vseh mapah (osebah)
    for person in os.listdir(input_dir):
        person_input_path = os.path.join(input_dir, person)
        person_output_path = os.path.join(output_dir, person)
        os.makedirs(person_output_path, exist_ok=True)

        for img_name in os.listdir(person_input_path):
            img_path = os.path.join(person_input_path, img_name)
            img = cv2.imread(img_path)

            if img is None:
                print(f"[WARN] Preskočena slika: {img_path}")
                continue

            # Pretvori v sivinsko
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

            # Odstrani šum (Gaussian blur)
            blurred = cv2.GaussianBlur(gray, (5, 5), 0)

            # Shrani obdelano sliko
            output_path = os.path.join(person_output_path, img_name)
            cv2.imwrite(output_path, blurred)

        print(f"[INFO] Obdelane slike za: {person}")

if __name__ == "__main__":
    preprocess_images()
