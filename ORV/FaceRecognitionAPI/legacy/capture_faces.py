import cv2
import os
import time

def capture_images(person_name, num_images=100, save_dir="data"):
    # Ustvari mapo za osebo
    person_path = os.path.join(save_dir, person_name)
    os.makedirs(person_path, exist_ok=True)

    # Zagon kamere
    cap = cv2.VideoCapture(0)
    count = 0

    print(f"[INFO] Začenjam zajem za osebo: {person_name}. Pritisni 'q' za prekinitev.")

    while count < num_images:
        ret, frame = cap.read()
        if not ret:
            print("[ERROR] Kamera ne deluje.")
            break

        img_name = f"img_{count}.jpg"
        img_path = os.path.join(person_path, img_name)
        cv2.imwrite(img_path, frame)
        count += 1

        cv2.putText(frame, f"Slika: {count}/{num_images}", (10, 30), 
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        cv2.imshow(f"Zajem - {person_name}", frame)

        time.sleep(1)

        if cv2.waitKey(1) & 0xFF == ord('q'):
            print("[INFO] Zajem prekinjen.")
            break

    cap.release()
    cv2.destroyAllWindows()
    print(f"[INFO] Zaključen zajem za {person_name}. Shrani {count} slik.")

if __name__ == "__main__":
    while True:
        name = input("Vnesi ime osebe (ali 'konec' za izhod): ").strip()
        if name.lower() == "konec":
            break
        capture_images(name)
