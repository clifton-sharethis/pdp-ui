import { Pencil } from "lucide-react";
import { useState, useEffect } from "react";
import Cropper, { Point, Area } from "react-easy-crop";

import Button from "./Button";
import Modal, { ModalProps } from "./Modal";


type ImageUploadModalProps = {
  onOpenChange: (isOpen: boolean) => void;
  onSelect: (file: File) => Promise<void>;
  isLoading: boolean;
} & ModalProps;

const ImageUploadModal: React.FC<ImageUploadModalProps> = ({
  onOpenChange,
  onSelect,
  isLoading,
  ...props
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string>("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);

      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
      validateFile(selectedFile);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const selectedFile = event.dataTransfer.files[0];
    validateFile(selectedFile);
  };

  const validateFile = (file: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const maxSize = 2 * 1024 * 1024;

    if (!validTypes.includes(file.type)) {
      setError("Only jpg, jpeg, png, or webp files are allowed.");
      setFile(null);
    } else if (file.size > maxSize) {
      setError("File size must be less than 2MB.");
      setFile(null);
    } else {
      setFile(file);
      setError("");
    }
  };

  const onCropComplete = (_: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  const createCroppedFile = async () => {
    if (!file || !croppedAreaPixels) return null;

    const image = new Image();
    image.src = previewUrl!;

    return new Promise<File>((resolve) => {
      image.onload = () => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        canvas.width = croppedAreaPixels.width;
        canvas.height = croppedAreaPixels.height;

        ctx?.drawImage(
          image,
          croppedAreaPixels.x,
          croppedAreaPixels.y,
          croppedAreaPixels.width,
          croppedAreaPixels.height,
          0,
          0,
          croppedAreaPixels.width,
          croppedAreaPixels.height
        );

        canvas.toBlob((blob) => {
          if (blob) {
            const croppedFile = new File([blob], file.name, {
              type: file.type,
              lastModified: Date.now(),
            });
            resolve(croppedFile);
          }
        }, file.type);
      };
    });
  };

  const handleSubmit = async () => {
    if (file) {
      const croppedFile = await createCroppedFile();
      if (croppedFile) {
        await onSelect(croppedFile);
        onOpenChange(false);
      }
    }
  };

  return (
    <Modal
      className="text-neutral-200"
      contentClassName="max-w-[500px] md:min-w-[500px]"
      title="Upload image"
      onOpenChange={(newOpenValue) => {
        setFile(null);
        onOpenChange(newOpenValue);
      }}
      {...props}
    >
      {previewUrl ? (
        <div className="relative w-full h-[350px] rounded-lg overflow-hidden mb-4">
          <Cropper
            image={previewUrl}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={setCrop}
            onCropComplete={onCropComplete}
            onZoomChange={setZoom}
            classes={{
              containerClassName: "relative w-full h-full !bg-white",
              cropAreaClassName:
                "border-2 border-white shadow-[0_0_0_9999em_rgba(0,0,0,0.5)]",
            }}
          />
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-10 w-48 bg-neutral-800/80 p-2 rounded">
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-royal"
            />
          </div>
          <label
            htmlFor="file-upload"
            className="absolute top-4 right-4 z-10 opacity-60 hover:opacity-100 bg-neutral-400/80 rounded-md p-0 grid place-items-center h-8 w-8 cursor-pointer transition-opacity"
          >
            <Pencil size={24} />
          </label>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center w-full min-h-[450px] border-2 border-dashed border-gray-400 rounded-lg p-4 hover:border-royal">
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="flex flex-col items-center justify-center w-full h-full cursor-pointer"
          >
            <div className="flex flex-col items-center justify-center h-full text-center">
              <p className="text-gray-500">Drag & Drop your image here, or</p>
              <p className="text-royal font-semibold">Click here to select</p>
            </div>
          </label>
          {error && (
            <div className="mt-4">
              <p className="text-red-500">{error}</p>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 w-full flex justify-end">
        <Button
          onClick={handleSubmit}
          disabled={!file || isLoading}
          loading={isLoading}
        >
          Submit
        </Button>
      </div>
    </Modal>
  );
};

export default ImageUploadModal;
