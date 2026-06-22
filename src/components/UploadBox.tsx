import { Upload } from "lucide-react";
import { ChangeEvent, DragEvent, ReactNode, useRef, useState } from "react";

import Button from "./Button";

export interface UploadBoxProps {
  children?: ReactNode;
  supportedExtensions?: string[];
  supportedMaxSize?: number;
  onLoad?: (file: File) => void;
  onSelect?: (file: File) => void;
  loading?: boolean;
}

const UploadBox: React.FC<UploadBoxProps> = ({
  children,
  supportedExtensions = ["parquet", "csv", "json", "tsv"],
  supportedMaxSize = 1024 * 1024 * 100, // 100MB
  onLoad,
  onSelect = () => {},
  loading,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const [selectedFile, setSelectedFile] = useState<File>();

  const [, setDragActive] = useState(false);
  const [msg, setMsg] = useState("");

  const processFile = (file: File) => {
    if (file) {
      const extension = file?.name?.match?.(/\.([^.]+)$/)?.[1] || "";
      if (supportedExtensions.includes(extension)) {
        if (file.size <= supportedMaxSize) {
          //do nothing
        } else {
          setMsg(`Size should be less than ${maxSizeText}`);
          return;
        }
      } else {
        setMsg(`".${extension}" format is not supported.`);
        return;
      }
      setSelectedFile(file);
      onLoad?.(file);
      setMsg(`Selected file: "${file.name}"`);
    }
  };

  const handleInputFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (["dragenter", "dragover"].includes(e.type)) {
      setDragActive(true);
    } else if ("dragleave" === e.type) {
      setDragActive(false);
    }
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const maxSizeKbs = supportedMaxSize / 1024;
  const maxSizeMbs = maxSizeKbs / 1024;
  const maxSizeText = maxSizeMbs >= 1 ? `${maxSizeMbs}Mbs` : `${maxSizeKbs}Kbs`;

  return (
    <form
      className="flex flex-col gap-4"
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onSubmit={(e) => e.preventDefault()}
    >
      <div className="p-8 border-2 border-dashed border-royal rounded-lg flex flex-col gap-6 justify-center items-center text-center">
        {msg ? <p className="text-sm">{msg}</p> : <Upload size={32} />}

        {children}

        <div>
          <div className="font-semibold">Drop your file here or</div>
          <button
            className="text-xl font-semibold text-royal"
            onClick={() => inputRef.current?.click()}
          >
            Browse
          </button>
          <input
            ref={inputRef}
            type="file"
            data-max-size={maxSizeKbs}
            id="getFile"
            className="hidden"
            accept={supportedExtensions.map((ext) => `.${ext}`).join(",")}
            onChange={handleInputFileChange}
          />
        </div>

        <div className="text-sm">
          <p>
            Supported files:{" "}
            <span className="font-semibold">
              {supportedExtensions.join(", ")}
            </span>
          </p>
          <p>
            Maximum size: <span className="font-semibold">{maxSizeText}</span>
          </p>
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          preset="royal"
          disabled={!selectedFile}
          loading={loading}
          onClick={() => onSelect(selectedFile as File)}
          className="w-auto px-6"
        >
          Submit
        </Button>
      </div>
    </form>
  );
};

export default UploadBox;
