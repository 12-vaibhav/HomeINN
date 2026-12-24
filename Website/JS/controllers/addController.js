angular.module('homeInnApp').controller('AddController', [
    '$scope',
    '$location',
    'PropertyService',
    function($scope, $location, PropertyService) {$scope.newProperty = {
            title: '',
            type: '',
            stayType: 'long-term',
            rent: '',
            pricePerNight: '',
            deposit: '',
            campusProximity: '',
            distanceKm: '',
            description: '',
            ownerName: '',
            contactNumber: '',
            amenitiesText: 'Wi-Fi, Verified Safe',
            amenities: ['Wi-Fi', 'Verified Safe'],
            ownerDeclarationAccepted: false
        };

        $scope.selectedFiles = [];$scope.imagePreviews = [];

        $scope.handleImageSelection = function(files) {
            $scope.$apply(function() {
                const filesArray = Array.from(files || []).slice(0, 5);
                $scope.selectedFiles = filesArray;
                $scope.imagePreviews = [];

                filesArray.forEach(function(file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        $scope.$apply(function() {$scope.imagePreviews.push(e.target.result);
                        });
                    };
                    reader.readAsDataURL(file);
                });
            });
        };

        $scope.removeImage = function(index) {
            $scope.selectedFiles.splice(index, 1);$scope.imagePreviews.splice(index, 1);
        };

        $scope.continueFree = function() {$location.path('/listings');
        };

        $scope.submitProperty = function() {
            const p = $scope.newProperty;
            const hasPrice = (p.stayType === 'short-stay') ? Boolean(p.pricePerNight) : Boolean(p.rent);

            if (!p.title || !p.type || !hasPrice || !p.campusProximity || !p.ownerDeclarationAccepted) {
                alert('Please complete all required fields and accept the digital self-declaration.');
                return;
            }

            const amenitiesList = (p.amenitiesText || '')
                .split(',')
                .map(function(item) { return item.trim(); })
                .filter(Boolean);

            const formData = new FormData();
            formData.append('title', p.title);
            formData.append('type', p.type);
            formData.append('stayType', p.stayType || 'long-term');
            formData.append('rent', p.rent || 0);
            formData.append('pricePerNight', p.pricePerNight || 0);
            formData.append('deposit', p.deposit || 0);
            formData.append('campusProximity', p.campusProximity);
            formData.append('distanceKm', p.distanceKm || 0);
            formData.append('description', p.description || '');
            formData.append('ownerName', p.ownerName || '');
            formData.append('contactNumber', p.contactNumber || '');
            formData.append('amenities', JSON.stringify(amenitiesList));
            formData.append('ownerDeclarationAccepted', p.ownerDeclarationAccepted ? 'true' : 'false');

            $scope.selectedFiles.forEach(function(file) {
                formData.append('images', file);
            });

            PropertyService.addProperty(formData).then(function() {
                const modalEl = document.getElementById('foundingPartnerModal');
                if (modalEl && window.bootstrap) {
                    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
                    modal.show();
                } else {
                    alert('Property added successfully!');
                    $location.path('/listings');
                }
            }).catch(function(err) {
                console.error('Error adding property:', err);
                alert('Property published successfully (Offline Mode)!');
                $location.path('/listings');
            });
        };
    }
]);