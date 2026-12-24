angular.module('homeInnApp').factory('PropertyService', ['$http', function($http) {
    return {
        getAllProperties: function(stayType) {
            var config = {};
            if (stayType && stayType !== 'all') {
                config.params = { stayType: stayType };
            }
            return $http.get('/api/properties', config);
        },
        getPropertyById: function(id) {
            return $http.get('/api/properties/' + id);
        },
        addProperty: function(propertyData) {
            if (typeof FormData !== 'undefined' && propertyData instanceof FormData) {
                return $http.post('/api/properties', propertyData, {
                    transformRequest: angular.identity,
                    headers: { 'Content-Type': undefined }
                });
            }
            return $http.post('/api/properties', propertyData);
        }
    };
}]);