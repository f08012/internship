/*
Frontend logic for background removal website.

Requirements:
- Handle image file selection
- Preview original image
- Send image to backend using fetch
- Receive processed image blob
- Display the result image
*/

const API_URL = 'http://localhost:8000';

document.getElementById('imageInput').addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    // Show original image preview
    const reader = new FileReader();
    reader.onload = function(e) {
        const originalImage = document.getElementById('originalImage');
        originalImage.src = e.target.result;
        originalImage.style.display = 'block';
    };
    reader.readAsDataURL(file);
});

async function submitImage() {
    const fileInput = document.getElementById('imageInput');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select an image first');
        return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    const loadingDiv = document.getElementById('loading');
    const resultImage = document.getElementById('resultImage');
    
    loadingDiv.style.display = 'block';
    resultImage.style.display = 'none';
    
    try {
        const response = await fetch(`${API_URL}/remove-bg`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        
        resultImage.src = url;
        resultImage.style.display = 'block';
        loadingDiv.style.display = 'none';
    } catch (error) {
        console.error('Error:', error);
        alert('Error processing image: ' + error.message);
        loadingDiv.style.display = 'none';
    }
}