
import React, { useState, useCallback, useMemo } from 'react';
import { enhancePhotoWithCaption, generateStagedImage, generateListingDescription } from './services/geminiService';
import type { EnhancedPhoto, StagedImage, LoadingStates } from './types';
import { fileToBase64 } from './utils';

// --- HELPER & UI COMPONENTS (Defined outside App to prevent re-creation on re-renders) ---

const Spinner: React.FC = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const UploadIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
    </svg>
);

const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.293 2.293a1 1 0 010 1.414L13 12l-1.293 1.293a1 1 0 01-1.414 0L8 10.414a1 1 0 010-1.414L10.293 6.707a1 1 0 011.414 0L13 8l2.293-2.293a1 1 0 011.414 0L18 7.414m-5 9.586l-2.293-2.293a1 1 0 00-1.414 0L8 17.293a1 1 0 000 1.414L10.293 21.a1 1 0 001.414 0L13 19.414l-2.293-2.293a1 1 0 00-1.414 0z" />
    </svg>
);

const SofaIcon: React.FC<{ className?: string }> = ({ className }) => (
     <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h6M9 11.25h6m-6 4.5h6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
    </svg>
);

const DocumentTextIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
    </svg>
);

const WorkflowStep: React.FC<{ icon: React.ReactNode; text: string; isLast?: boolean }> = ({ icon, text, isLast = false }) => (
    <>
        <div className="flex flex-col items-center text-center w-24">
            <div className="flex items-center justify-center w-12 h-12 bg-brand-blue/10 text-brand-blue rounded-full mb-2">
                {icon}
            </div>
            <span className="text-xs font-semibold text-brand-gray-dark">{text}</span>
        </div>
        {!isLast && <div className="flex-1 border-t-2 border-dashed border-gray-300 self-center mx-1 md:mx-2" />}
    </>
);

const Workflow: React.FC = () => (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
         <div className="flex items-stretch justify-center">
            <WorkflowStep icon={<UploadIcon className="w-6 h-6" />} text="Upload Photos" />
            <WorkflowStep icon={<SparklesIcon className="w-6 h-6" />} text="Enhance & Caption" />
            <WorkflowStep icon={<SofaIcon className="w-6 h-6" />} text="Virtual Stage" />
            <WorkflowStep icon={<DocumentTextIcon className="w-6 h-6" />} text="Generate Listing" isLast />
        </div>
    </div>
);

const ApiKeyGuide: React.FC = () => (
    <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-brand-gray-dark space-y-2 transition-all duration-300 ease-in-out">
        <h4 className="font-bold">How to get your Gemini API Key:</h4>
        <ol className="list-decimal list-inside space-y-1">
            <li>Go to <a href="https://aistudio.google.com/" target="_blank" rel="noopener noreferrer" className="text-brand-blue hover:underline font-semibold">Google AI Studio</a>.</li>
            <li>Click on <strong>"Get API key"</strong>, then <strong>"Create API key"</strong>.</li>
            <li>If prompted, choose or create a new Google Cloud project.</li>
            <li>Copy the generated key and paste it into the input field above.</li>
        </ol>
        <p>
            For a visual guide, <a href="https://www.youtube.com/watch?v=SWSJ4c4BWdM" target="_blank" rel="noopener noreferrer" className="text-brand-blue hover:underline font-semibold">watch this short video</a>.
        </p>
    </div>
);

interface PhotoUploaderProps {
    onFilesChange: (files: File[]) => void;
    isLoading: boolean;
    disabled?: boolean;
}
const PhotoUploader: React.FC<PhotoUploaderProps> = ({ onFilesChange, isLoading, disabled }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            onFilesChange(Array.from(e.target.files));
        }
    };
    const handleDrag = useCallback((e: React.DragEvent) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setIsDragging(true);
        } else if (e.type === "dragleave") {
            setIsDragging(false);
        }
    }, [disabled]);

    const handleDrop = useCallback((e: React.DragEvent) => {
        if (disabled) return;
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onFilesChange(Array.from(e.dataTransfer.files));
            e.dataTransfer.clearData();
        }
    }, [onFilesChange, disabled]);

    const borderStyle = isDragging ? 'border-brand-blue' : 'border-gray-300 hover:border-brand-blue';
    const disabledClasses = disabled ? 'bg-gray-100 cursor-not-allowed opacity-60' : 'bg-gray-50 cursor-pointer';

    return (
        <label
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative flex flex-col items-center justify-center w-full p-8 border-2 border-dashed ${disabled ? 'border-gray-300' : borderStyle} rounded-lg transition-colors ${disabledClasses}`}
        >
            <UploadIcon className="w-12 h-12 text-gray-400" />
            <p className="mt-4 text-center text-brand-gray">
                <span className={`font-semibold ${disabled ? '' : 'text-brand-blue'}`}>Click to upload</span> or drag and drop photos
            </p>
            <p className="text-xs text-gray-500">PNG, JPG, or WEBP</p>
            <input type="file" multiple accept="image/png, image/jpeg, image/webp" className="hidden" onChange={handleFileChange} disabled={isLoading || disabled} />
        </label>
    );
};

interface AppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    isLoading?: boolean;
}
const AppButton: React.FC<AppButtonProps> = ({ children, isLoading, disabled, ...props }) => (
    <button
        disabled={disabled || isLoading}
        className="flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white transition-colors bg-brand-blue rounded-lg shadow-md hover:bg-brand-blue-dark disabled:bg-gray-400 disabled:cursor-not-allowed"
        {...props}
    >
        {isLoading && <Spinner />}
        {children}
    </button>
);

const AppSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="p-8 bg-white border border-gray-200 rounded-xl shadow-sm">
        <h2 className="text-2xl font-bold text-brand-gray-dark mb-6 pb-4 border-b border-gray-200">{title}</h2>
        {children}
    </div>
);

// --- MAIN APPLICATION COMPONENT ---

export default function App() {
    const [apiKey, setApiKey] = useState('');
    const [showApiGuide, setShowApiGuide] = useState(false);
    const [originalPhotos, setOriginalPhotos] = useState<File[]>([]);
    const [enhancedPhotos, setEnhancedPhotos] = useState<EnhancedPhoto[]>([]);
    const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
    const [keywords, setKeywords] = useState<string>('');
    const [listingDescription, setListingDescription] = useState<string>('');
    const [loading, setLoading] = useState<LoadingStates>({
        enhancing: false,
        staging: false,
        listing: false,
    });
    const [error, setError] = useState<string | null>(null);

    const checkApiKey = () => {
        if (!apiKey) {
            setError("Please enter your Gemini API Key to proceed.");
            return false;
        }
        setError(null);
        return true;
    };

    const handleFileChange = (files: File[]) => {
        setOriginalPhotos(files);
        setEnhancedPhotos([]);
        setStagedImages([]);
        setListingDescription('');
        setError(null);
    };

    const handleEnhancePhotos = async () => {
        if (!checkApiKey() || originalPhotos.length === 0) return;
        setLoading(prev => ({ ...prev, enhancing: true }));
        try {
            const enhancementPromises = originalPhotos.map(async (file, index) => {
                const base64Image = await fileToBase64(file);
                const { enhancedImage, caption } = await enhancePhotoWithCaption(base64Image, file.type, apiKey);
                return {
                    id: `${Date.now()}-${index}`,
                    enhancedUrl: `data:image/jpeg;base64,${enhancedImage}`,
                    caption,
                };
            });
            const results = await Promise.all(enhancementPromises);
            setEnhancedPhotos(results);
        } catch (e: any) {
            console.error(e);
            setError(`Failed to enhance photos: ${e.message}. Please check your API key and try again.`);
        } finally {
            setLoading(prev => ({ ...prev, enhancing: false }));
        }
    };

    const handleVirtualStage = async () => {
        if (!checkApiKey()) return;
        setLoading(prev => ({ ...prev, staging: true }));
        try {
            const stagingPrompt = `Generate a photorealistic, virtually staged image of an empty room for a real estate listing. The style should be bright, modern, and appealing. Keywords for inspiration: ${keywords || 'neutral, cozy, minimalist'}.`;
            const stagingPromises = [
                generateStagedImage(stagingPrompt + " Scene: Living Room.", apiKey),
                generateStagedImage(stagingPrompt + " Scene: Home Office.", apiKey),
            ];
            const results = await Promise.all(stagingPromises);
            const newStagedImages = results.map((base64Image, index) => ({
                id: `${Date.now()}-staged-${index}`,
                url: `data:image/jpeg;base64,${base64Image}`,
                prompt: stagingPrompt,
            }));
            setStagedImages(newStagedImages);
        } catch (e: any) {
            console.error(e);
            setError(`Failed to generate virtual staging: ${e.message}. Please check your API key and try again.`);
        } finally {
            setLoading(prev => ({ ...prev, staging: false }));
        }
    };

    const handleGenerateListing = async () => {
        if (!checkApiKey()) return;
        setLoading(prev => ({ ...prev, listing: true }));
        try {
            const photoDescriptions = enhancedPhotos.map((p, i) => `Photo ${i + 1} shows: ${p.caption}`).join('\n');
            const listingPrompt = `Create a persuasive and appealing real estate property listing description. Incorporate the following details:\n\n- Keywords: ${keywords}\n- Property features from photos:\n${photoDescriptions}\n- The property also features a virtually staged modern living room and a cozy home office to help buyers envision the space.\n\nWrite in a professional, inviting tone. The description should be around 150-200 words.`;
            const description = await generateListingDescription(listingPrompt, apiKey);
            setListingDescription(description);
        } catch (e: any) {
            console.error(e);
            setError(`Failed to generate listing description: ${e.message}. Please check your API key and try again.`);
        } finally {
            setLoading(prev => ({ ...prev, listing: false }));
        }
    };

    const isApiKeyMissing = !apiKey.trim();
    const isEnhanceDisabled = useMemo(() => isApiKeyMissing || originalPhotos.length === 0 || loading.enhancing, [isApiKeyMissing, originalPhotos, loading.enhancing]);
    const isStageDisabled = useMemo(() => isApiKeyMissing || enhancedPhotos.length === 0 || loading.staging, [isApiKeyMissing, enhancedPhotos, loading.staging]);
    const isListingDisabled = useMemo(() => isApiKeyMissing || stagedImages.length === 0 || loading.listing, [isApiKeyMissing, stagedImages, loading.listing]);

    return (
        <div className="font-sans min-h-screen bg-gray-50 text-brand-gray">
            <header className="bg-white shadow-sm sticky top-0 z-10">
                <div className="container mx-auto px-6 py-4">
                    <h1 className="text-3xl font-bold text-brand-gray-dark">AI Real Estate Collateral Generator</h1>
                </div>
            </header>

            <main className="container mx-auto px-6 py-10">
                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-6" role="alert">
                        <strong className="font-bold">Error: </strong>
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}
                
                <div className="mb-8">
                    <Workflow />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    {/* --- Left Column: Inputs & Actions --- */}
                    <div className="space-y-8">
                        <AppSection title="Step 1: Configure API Key">
                             <div className="space-y-4">
                                <p className="text-sm">Enter your Google Gemini API key to enable AI features. Your key is not stored.</p>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => {
                                        setApiKey(e.target.value);
                                        if (error && e.target.value.trim()) {
                                            setError(null);
                                        }
                                    }}
                                    placeholder="Enter your Gemini API key"
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent transition"
                                />
                                <button onClick={() => setShowApiGuide(!showApiGuide)} className="text-sm text-brand-blue hover:underline">
                                    {showApiGuide ? 'Hide' : 'Show'} guide: How to get an API key?
                                </button>
                                {showApiGuide && <ApiKeyGuide />}
                            </div>
                        </AppSection>

                        <AppSection title="Step 2: Upload Photos & Keywords">
                            <div className="space-y-6">
                                <PhotoUploader onFilesChange={handleFileChange} isLoading={loading.enhancing} disabled={isApiKeyMissing} />
                                 {originalPhotos.length > 0 && (
                                     <div className="grid grid-cols-4 gap-2">
                                         {originalPhotos.map((file, index) => (
                                             <img key={index} src={URL.createObjectURL(file)} alt={`upload-preview-${index}`} className="w-full h-20 object-cover rounded-md" />
                                         ))}
                                     </div>
                                 )}
                                <input
                                    type="text"
                                    value={keywords}
                                    onChange={(e) => setKeywords(e.target.value)}
                                    placeholder="e.g., modern, spacious, waterfront, family-friendly"
                                    disabled={isApiKeyMissing}
                                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent transition disabled:bg-gray-100"
                                />
                                <AppButton onClick={handleEnhancePhotos} isLoading={loading.enhancing} disabled={isEnhanceDisabled}>
                                    Enhance Photos & Generate Captions
                                </AppButton>
                            </div>
                        </AppSection>

                        {enhancedPhotos.length > 0 && (
                            <AppSection title="Step 3: Virtual Staging">
                                <p className="mb-6">Generate virtually staged images for empty rooms to showcase the property's potential.</p>
                                <AppButton onClick={handleVirtualStage} isLoading={loading.staging} disabled={isStageDisabled}>
                                    Create Virtual Stage
                                </AppButton>
                            </AppSection>
                        )}

                        {stagedImages.length > 0 && (
                             <AppSection title="Step 4: Generate Listing">
                                <p className="mb-6">Use all the generated assets to create a compelling property listing description.</p>
                                <AppButton onClick={handleGenerateListing} isLoading={loading.listing} disabled={isListingDisabled}>
                                    Generate Listing Description
                                </AppButton>
                            </AppSection>
                        )}
                    </div>

                    {/* --- Right Column: Outputs --- */}
                    <div className="space-y-8">
                        {enhancedPhotos.length > 0 && (
                            <AppSection title="Photo Editor">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {enhancedPhotos.map((photo) => (
                                        <div key={photo.id} className="border border-gray-200 rounded-lg overflow-hidden">
                                            <img src={photo.enhancedUrl} alt="Enhanced property" className="w-full h-48 object-cover"/>
                                            <p className="p-4 text-sm bg-gray-50">{photo.caption}</p>
                                        </div>
                                    ))}
                                </div>
                            </AppSection>
                        )}

                         {stagedImages.length > 0 && (
                            <AppSection title="Virtual Stage Gallery">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                     {stagedImages.map((image) => (
                                        <div key={image.id} className="rounded-lg overflow-hidden border border-gray-200">
                                            <img src={image.url} alt="Virtually staged" className="w-full h-64 object-cover"/>
                                        </div>
                                     ))}
                                </div>
                            </AppSection>
                        )}

                        {listingDescription && (
                            <AppSection title="Generated Listing Description">
                                <div className="relative">
                                    <textarea
                                        readOnly
                                        value={listingDescription}
                                        className="w-full h-64 p-3 border border-gray-300 rounded-lg bg-gray-50 focus:outline-none"
                                    />
                                    <p className="text-right text-sm mt-2 text-gray-500">
                                        {listingDescription.length} characters
                                    </p>
                                </div>
                            </AppSection>
                        )}

                    </div>
                </div>
            </main>
        </div>
    );
}
