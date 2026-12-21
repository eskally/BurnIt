import cv2
import os
import numpy as np

def apply_augmentations(image):
    augmented_images = []

    # 1. Horizontal Flip
    flip = cv2.flip(image, 1)
    augmented_images.append(('flip', flip))

    # 2. Increase Brightness
    bright = cv2.convertScaleAbs(image, alpha=1.2, beta=30)
    augmented_images.append(('bright', bright))

    # 3. Rotation (+10 degrees)
    h, w = image.shape[:2]
    matrix = cv2.getRotationMatrix2D((w // 2, h // 2), 10, 1)
    rotated = cv2.warpAffine(image, matrix, (w, h))
    augmented_images.append(('rotated', rotated))

    # 4. Add Gaussian Noise
    noise = np.random.normal(0, 10, image.shape).astype(np.uint8)
    noisy = cv2.add(image, noise)
    augmented_images.append(('noisy', noisy))

    return augmented_images

def preprocess_images(input_dir="data", output_dir="processed"):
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

            # Gaussian Blur
            blurred = cv2.GaussianBlur(gray, (5, 5), 0)

            # Shrani osnovno obdelano sliko
            base_name = os.path.splitext(img_name)[0]
            cv2.imwrite(os.path.join(person_output_path, f"{base_name}_orig.jpg"), blurred)

            # Ustvari augmentacije
            augmented = apply_augmentations(blurred)
            for suffix, aug_img in augmented:
                filename = f"{base_name}_{suffix}.jpg"
                cv2.imwrite(os.path.join(person_output_path, filename), aug_img)

        print(f"[INFO] Obdelane in augmentirane slike za: {person}")

if __name__ == "__main__":
    preprocess_images()
