sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/Element",
    "sap/m/MessageToast",
    "sap/ndc/BarcodeScanner"
], function (Controller, JSONModel, Element, MessageToast, BarcodeScanner) {
    "use strict";

    return Controller.extend("zsdautobatchdetermination.controller.Sub", {
        onInit: function () {
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.getRoute("RouteSub").attachPatternMatched(this._onObjectMatched, this);

            this.getView().setModel(new JSONModel(), "GateEntryModel");
            this.getView().setModel(new JSONModel(), "DeliveyItemModel");

            this.getView().setModel(new JSONModel({ ScanResult: "" }), "ScanModel");

            this._batchDataMap = {};
        },

        _onObjectMatched: function (oEvent) {
            let args = oEvent.getParameter("arguments");
            let Gateentryno = decodeURIComponent(args.Gateentryno);
            let Delivery = decodeURIComponent(args.Delivery);
            let Vehicleno = decodeURIComponent(args.Vehicleno);

            let oModel = this.getView().getModel("GateEntryModel");
            oModel.setProperty("/Gateentryno", Gateentryno);
            oModel.setProperty("/Delivery", Delivery);
            oModel.setProperty("/Vehicleno", Vehicleno);

            this.fetchDeliveryData(Gateentryno, Delivery, Vehicleno);
        },

        // fetchDeliveryData: function (Gateentryno, Delivery) {
        //     let that = this;
        //     let aFilters = [];

        //     if (Gateentryno) {
        //         aFilters.push(new sap.ui.model.Filter("Gateentryno", sap.ui.model.FilterOperator.EQ, Gateentryno));
        //     }
        //     if (Delivery) {
        //         aFilters.push(new sap.ui.model.Filter("Vbeln", sap.ui.model.FilterOperator.EQ,Delivery));
        //     }

        //     this.getView().getModel().read("/ZDelivery_ItemsSet", {
        //         filters: aFilters,
        //         success: function (oData) {
        //             let uniqueMap = new Map();
        //             oData.results.forEach(item => {
        //                 let key = item.Vbeln + "_" + item.Posnr;
        //                 if (!uniqueMap.has(key)) {
        //                     uniqueMap.set(key, {
        //                         Gateentryno: item.Gateentryno,
        //                         Vehicleno: item.Vehicleno,
        //                         Delivery: item.Vbeln,
        //                         DeliveryItem: item.Posnr,
        //                         Material: item.Matnr,
        //                         Description: item.Maktx,
        //                         Plant: item.Werks,
        //                         UOM: item.Meins,
        //                         Batch: item.Charg,
        //                         OrderQty: item.Lfimg
        //                     });
        //                 }
        //             });

        //             let sData = Array.from(uniqueMap.values()).sort((a, b) => parseInt(a.DeliveryItem) - parseInt(b.DeliveryItem));
        //             that.getView().getModel("DeliveyItemModel").setData({ results: sData });
        //             if (sData.length > 0) {
        //                 that.getView().getModel("GateEntryModel").setProperty("/DeliveryItem", sData[0].DeliveryItem);
        //                 that.getView().getModel("GateEntryModel").setProperty("/Material", sData[0].Material);
        //                 that.getView().getModel("GateEntryModel").setProperty("/itemOrderQty", sData[0].OrderQty);
        //             }
        //         },
        //         error: function () {
        //             console.log("Error fetching delivery data");
        //         }
        //     });
        // },

        fetchDeliveryData: function (Gateentryno, Delivery, Vehicleno) {
            let that = this;
            let aFilters = [];

            if (Gateentryno) {
                aFilters.push(new sap.ui.model.Filter("Gateentryno", sap.ui.model.FilterOperator.EQ, Gateentryno));
            }
            if (Delivery) {
                aFilters.push(new sap.ui.model.Filter("Vbeln", sap.ui.model.FilterOperator.EQ, Delivery));
            }
            if (Vehicleno) {
                aFilters.push(new sap.ui.model.Filter("Vehicleno", sap.ui.model.FilterOperator.EQ, Vehicleno));
            }

            this.getView().getModel().read("/ZDelivery_ItemsSet", {
                filters: aFilters,
                success: function (oData) {
                    let uniqueMap = new Map();
                    oData.results.forEach(item => {
                        let key = item.Vbeln + "_" + item.Posnr;
                        if (!uniqueMap.has(key)) {
                            uniqueMap.set(key, {
                                Gateentryno: item.Gateentryno,
                                Vehicleno: item.Vehicleno,
                                Delivery: item.Vbeln,
                                DeliveryItem: item.Posnr,
                                Material: item.Matnr,
                                Description: item.Maktx,
                                Plant: item.Werks,
                                UOM: item.Meins,
                                Batch: item.Charg,
                                OrderQty: item.Lfimg
                            });
                        }
                    });

                    let sData = Array.from(uniqueMap.values()).sort((a, b) => parseInt(a.DeliveryItem) - parseInt(b.DeliveryItem));
                    that._allDeliveryData = sData;
                    that._currentIndex = 0;

                    if (sData.length > 0) {
                        let nextItem = sData[0];

                        that.getView().getModel("GateEntryModel").setProperty("/DeliveryItem", nextItem.DeliveryItem);
                        that.getView().getModel("GateEntryModel").setProperty("/Material", nextItem.Material);
                        that.getView().getModel("GateEntryModel").setProperty("/itemOrderQty", nextItem.OrderQty);
                    }
                    that.getView().getModel("DeliveyItemModel").setData({ results: [] });
                },
                error: function () {
                    console.log("Error fetching delivery data");
                }
            });
        },


        BatchvalueHelp: function () {
            let that = this;
            let aFilters = [];
            if (!this.Batch) {
                this.Batch = sap.ui.xmlfragment("zsdautobatchdetermination.view.Batch", this);
                this.getView().addDependent(this.Batch);
            }
    
            this.Batch.open();
            this.Batch.setBusy(true);
            let aData = this.getView().getModel("GateEntryModel").getData();
            let Delivery = aData.Delivery;
            let DeliveryItem = aData.DeliveryItem;
        
            // Create filters
            if (Delivery) {
                aFilters.push(new sap.ui.model.Filter("Vbeln", sap.ui.model.FilterOperator.EQ, Delivery));
            }
        
            if (DeliveryItem) {
                aFilters.push(new sap.ui.model.Filter("Posnr", sap.ui.model.FilterOperator.EQ, DeliveryItem));
            }
        
            // Call OData service
            this.getView().getModel().read("/Z_BATCH_VALUESet", {
                filters: aFilters,
                success: function (oData) {
                    console.log("+++ Value Help Success:", oData);
                    let oUnique = {};
                    let aResult = [];
        
                    oData.results.forEach(function (item) {
                        if (!oUnique[item.Charg]) {
                            oUnique[item.Charg] = true;
                            aResult.push({ Batch: item.Charg });
                        }
                    });
        
                    // Set model for value help
                    let oModel = new sap.ui.model.json.JSONModel({ results: aResult });
                    that.getView().setModel(oModel, "BatchModel");
                    that.Batch.setBusy(false);
                },
                error: function (oError) {
                    sap.m.MessageToast.show("Error during Value Help");
                    console.error("Value Help Error:", oError);
                    that.Batch.setBusy(false);
                }
            });
        },
        
        BatchValueHelpConfirm: function (oEvent) {
            let oSelectedItem = oEvent.getParameter("selectedItem");
            if (!oSelectedItem) {
                return;
            }
            let sBatch = oSelectedItem.getTitle();
            this.getView().getModel("GateEntryModel").setProperty("/Batch", sBatch);
        },
        
        BatchSearchHelp: function (oEvent) {
            let sValue = oEvent.getParameter("value");
            let oFilter = new sap.ui.model.Filter("Batch", sap.ui.model.FilterOperator.Contains, sValue);
        
            let oBinding = oEvent.getSource().getBinding("items");
            oBinding.filter([oFilter]);
        }
        ,

        
        onGoToNextLineItem: function () {
            let oModel = this.getView().getModel("DeliveyItemModel");
            if (this._currentIndex < this._allDeliveryData.length) {
                let nextItem = this._allDeliveryData[this._currentIndex];
                let sDeliveryItem = nextItem.DeliveryItem;

                this.getView().getModel("GateEntryModel").setProperty("/DeliveryItem", sDeliveryItem);
                this.getView().getModel("GateEntryModel").setProperty("/Material", nextItem.Material);
                this.getView().getModel("GateEntryModel").setProperty("/itemOrderQty", nextItem.OrderQty);
                oModel.setProperty("/results", this._batchDataMap[sDeliveryItem] || []);

                this._currentIndex++;
            } else {
                sap.m.MessageToast.show("No more line items to add.");
            }
        },


        onGoToPreviousLineItem: function () {
            if (this._currentIndex > 0) {
                this._currentIndex--;

                let oModel = this.getView().getModel("DeliveyItemModel");
                let previousItem = this._allDeliveryData[this._currentIndex - 1];
                let sDeliveryItem = previousItem.DeliveryItem;

                this.getView().getModel("GateEntryModel").setProperty("/DeliveryItem", sDeliveryItem);
                this.getView().getModel("GateEntryModel").setProperty("/Material", previousItem.Material);
                this.getView().getModel("GateEntryModel").setProperty("/itemOrderQty", previousItem.OrderQty);
                oModel.setProperty("/results", this._batchDataMap[sDeliveryItem] || []);
            } else {
                sap.m.MessageToast.show("Already at the first item.");
            }
        },
        
  
        onAddBatch: function () {
            let oTable = this.byId("idTable");
            let sFilters = [];
            let oModel = this.getView().getModel("DeliveyItemModel");
            let aData = oModel.getProperty("/results") || [];

            let oGateModel = this.getView().getModel("GateEntryModel");
            let sDeliveryItem = oGateModel.getProperty("/DeliveryItem");
            let sBatch = oGateModel.getProperty("/Batch") || "";
            let sDelivery = oGateModel.getProperty("/Delivery");
            if (!sBatch) {
                MessageToast.show("Please enter a Batch.");
                return;
            }

            if (!sDeliveryItem) {
                MessageToast.show("No Delivery Item selected.");
                return;
            }
            sFilters.push(new sap.ui.model.Filter("Charg", sap.ui.model.FilterOperator.EQ, sBatch));
            sFilters.push(new sap.ui.model.Filter("Vbeln", sap.ui.model.FilterOperator.EQ, sDelivery));
            sFilters.push(new sap.ui.model.Filter("Posnr", sap.ui.model.FilterOperator.EQ, sDeliveryItem));

            this.getView().getModel().read("/ZBatch_validSet", {
                filters: sFilters,
                success: function (oData) {
                    if (oData.results && oData.results.length > 0) {
                        let oFetched = oData.results[0];
                        let oNewRow = {
                            Delivery: sDelivery,
                            DeliveryItem: sDeliveryItem,
                            Material: oFetched.Matnr || "",
                            Description: oFetched.Maktx || "",
                            Plant: oFetched.Werks || "",
                            UOM: oFetched.Meins || "",
                            Batch: oFetched.Charg || "",
                            OrderQuantity: oFetched.Fkimg || ""
                        };
                        if (!oFetched.Charg){
                            MessageToast.show("Invalid Batch")
                            return;
                        }
                        if (!this._batchDataMap[sDeliveryItem]) {
                            this._batchDataMap[sDeliveryItem] = [];
                        }

                        let aSelectedIndices = oTable.getSelectedIndices();
                        if (aSelectedIndices.length > 0) {
                            aSelectedIndices.sort((a, b) => a - b);
                            let insertIndex = aSelectedIndices[0];
                            this._batchDataMap[sDeliveryItem].splice(insertIndex + 1, 0, oNewRow);
                        } else {
                            this._batchDataMap[sDeliveryItem].push(oNewRow);
                        }
                        oModel.setProperty("/results", this._batchDataMap[sDeliveryItem]);
                    } else {
                        MessageToast.show("Invalid Batch, Please check the entry.");
                    }
                }.bind(this),
                error: function () {
                    MessageToast.show("Error fetching batch data.");
                }
            });
        },


        onScanSuccess: function (oEvent) {
            const resultText = oEvent.getParameter("text");

            if (resultText) {
                let oModel = this.getView().getModel("DeliveyItemModel");
                let aData = oModel.getProperty("/results") || [];
                this.getView().getModel("GateEntryModel").setProperty("/Batch", resultText);
                if (aData.length > 0) {
                    aData[aData.length - 1].Batch = resultText;

                    oModel.setProperty("/results", aData);
                    MessageToast.show("Scan Success: " + resultText + " applied to last row.");
                } else {
                    MessageToast.show("No rows available to update.");
                }
            }
        },

        onScanError: function (oEvent) {
            MessageToast.show("Scan failed: " + oEvent.getParameter("text"));
        },

        onScanCancel: function () {
            MessageToast.show("Scan cancelled");
        },
        onCompleteLoading: function () {
            let that = this;
        
            let sData = this.getView().getModel("GateEntryModel").getData();
            const sDataArray = [sData];
        
            const oItemModel = this.getView().getModel("DeliveyItemModel");
            const aItemData = oItemModel.getData().results;
            const oMainModel = this.getView().getModel();
            sDataArray.forEach(function (header) {
                const matchingItems = aItemData.filter(item => item.Delivery === header.Delivery);
                const batchItems = matchingItems.map(item => ({
                    "Vbeln": item.Delivery,
                    "Posnr": item.DeliveryItem,
                    "Charg": item.Batch,
                    "Lfimg": item.OrderQuantity
                }));
                const oEntry = {
                    "Gateentryno": header.Gateentryno,
                    "Vehicleno": header.Vehicleno,
                    "Vbeln": header.Delivery,
                    "BatchHeaderToItemNav": batchItems
                };
                oMainModel.create("/ZST_BATCHDET_HEADSet", oEntry, {
                    success: function (oData) {
                        sap.m.MessageBox.success(" Data created successfully.");
                    },
                    error: function (oError) {
                        sap.m.MessageBox.error("failed to create Data .")
                    }
                });
            });
        },
        
        onDeleteRow: function () {
            let oModel = this.getView().getModel("DeliveyItemModel");
            let aData = oModel.getProperty("/results") || [];

            if (aData.length === 0) {
                sap.m.MessageToast.show("No rows to delete.");
                return;
            }
            aData.pop();
            oModel.setProperty("/results", aData);
            this.byId("idTable").clearSelection();
        },

        _onNavBack: function () {
            sap.ui.core.UIComponent.getRouterFor(this).navTo("RouteView1");
        }
    });
});
